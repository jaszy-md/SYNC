import { hammerActionPoint } from '../src/stages/stage02/crafting/hammerInteraction.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { InputManager } from '../src/core/input.js';
import { Stage2 } from '../src/stages/stage02/stage02.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { WORLD } from '../src/stages/stage02/stage02Layout.js';
import { PlankCrafting } from '../src/stages/stage02/crafting/plankCrafting.js';
import { hitPart } from '../src/stages/stage02/crafting/dragPlacement.js';
import {
  createCraftParts,
  HAMMER_STORAGE,
  nailHead,
  benchFrame,
} from '../src/stages/stage02/crafting/craftingConfig.js';
import { partPose, withObjectTransform } from '../src/stages/stage02/crafting/objectTransform.js';
import { drawCrafting } from '../src/stages/stage02/crafting/craftingView.js';
import { CraftingPilot, simulatedPad } from '../test-support/craftingPilot.js';
import { placeCraftPart, settleHammer } from '../test-support/crafting.js';

function manager(t, pads) {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { getGamepads: () => pads },
  });
  t.after(() =>
    saved ? Object.defineProperty(globalThis, 'navigator', saved) : delete globalThis.navigator,
  );
  const target = new EventTarget(),
    input = new InputManager(target);
  input.pads();
  return input;
}
function open() {
  const craft = new PlankCrafting();
  craft.open({ id: 0 });
  craft.update(1.7);
  craft.opacity = 1;
  return craft;
}
function readyHammer() {
  const craft = open();
  for (const phase of ['planks', 'connectors', 'nails'])
    for (const part of craft.parts.filter((p) => p.phase === phase)) placeCraftPart(craft, part);
  return craft;
}
function ctxRecorder() {
  const calls = [];
  return new Proxy(
    { calls, globalAlpha: 1 },
    {
      get(target, key) {
        if (key in target) return target[key];
        return (...args) => calls.push([key, ...args]);
      },
    },
  );
}

test('slender boards preserve plank path length, connectors and nails fit the assembled boards', () => {
  const parts = createCraftParts(),
    boards = parts.filter((p) => p.kind === 'plank');
  assert.equal(
    boards.reduce((sum, p) => sum + p.w, 0),
    490,
  );
  assert.ok(boards.every((p) => p.w / p.h >= 5 && p.w / p.h <= 7));
  for (const part of parts.filter((p) => p.kind !== 'plank'))
    assert.ok(
      Math.abs(part.target.y - boards[0].target.y) + (part.kind === 'connector' ? part.h / 2 : 0) <=
        boards[0].h / 2,
    );
});

test('rotated and scaled hit testing rejects points outside the true plank shape and rendering uses the same pose', () => {
  const part = { x: 200, y: 200, w: 240, h: 40, angle: Math.PI / 4, scale: 0.75 };
  assert.equal(hitPart({ x: 200, y: 200 }, part), true);
  assert.equal(hitPart({ x: 260, y: 200 }, part), false);
  assert.equal(hitPart({ x: 250, y: 250 }, part), true);
  const ctx = ctxRecorder();
  withObjectTransform(ctx, partPose(part), () => ctx.strokeRect(-120, -20, 240, 40));
  assert.ok(ctx.calls.some(([name, value]) => name === 'rotate' && value === part.angle));
  assert.ok(ctx.calls.some(([name, x, y]) => name === 'scale' && x === 0.75 && y === 0.75));
});

test('one click picks up, pointer movement without buttons carries, a second click places, cancellation restores', () => {
  const craft = open(),
    [a, b] = craft.parts;
  craft.pointerDown(a.home);
  craft.pointerUp();
  assert.equal(craft.held.part, a);
  craft.pointerMove({ x: a.target.x + 7, y: a.target.y });
  assert.equal(craft.interactionState, 'valid-placement');
  craft.pointerDown(craft.cursor);
  assert.equal(a.placed, true);
  assert.equal(craft.held, null);
  craft.pointerDown(b.home);
  craft.pointerUp();
  craft.pointerMove({ x: 580, y: 380 });
  craft.cancelPointer();
  assert.equal(b.placed, false);
  assert.equal(b.x, b.home.x);
});

test('object feedback disappears after 550ms while permanent checkmarks only belong to completed steps', () => {
  const craft = open();
  placeCraftPart(craft, craft.parts[0]);
  assert.equal(craft.parts[0].feedback, 0.55);
  craft.update(0.7);
  assert.equal(craft.parts[0].feedback, 0);
  const ctx = ctxRecorder();
  drawCrafting(ctx, craft, WORLD);
  const strokes = ctx.calls.filter(([name]) => name === 'moveTo');
  assert.equal(
    strokes.some(([, x, y]) => x === -4 && y === 0),
    false,
    'no complete step yet',
  );
  placeCraftPart(craft, craft.parts[1]);
  craft.update(0.7);
  const done = ctxRecorder();
  drawCrafting(done, craft, WORLD);
  assert.equal(
    done.calls.filter(([name, x, y]) => name === 'moveTo' && x === -4 && y === 0).length,
    1,
  );
});

test('all rack materials render in the first phase but cannot be selected before their step', () => {
  const craft = open(),
    ctx = ctxRecorder();
  drawCrafting(ctx, craft, WORLD);
  for (const part of craft.parts.filter((p) => p.kind !== 'plank')) {
    assert.ok(
      ctx.calls.some(
        ([name, x, y]) => name === 'translate' && x === part.home.x && y === part.home.y,
      ),
    );
    craft.pointerDown(part.home);
    assert.equal(craft.held, null);
  }
  craft.pointerDown(HAMMER_STORAGE);
  settleHammer(craft);
  assert.equal(craft.hammer.selected, false);
});

test('virtual cursor has deadzone, bounds, continuous movement and does not jump when switching devices', (t) => {
  const pad = simulatedPad(3),
    input = manager(t, [pad]);
  input.assignments = [3, null];
  const craft = open();
  pad.axes[0] = 0.12;
  pad.axes[1] = -0.08;
  assert.equal(input.sampleCrafting(0).x, 0);
  const previous = { ...craft.cursor };
  pad.axes[0] = 1;
  pad.axes[1] = 0;
  craft.handleControls(0.05, input.sampleCrafting(0));
  assert.ok(craft.cursor.x > previous.x && craft.cursor.x < previous.x + 20);
  for (let i = 0; i < 200; i++) craft.handleControls(0.05, input.sampleCrafting(0));
  assert.equal(craft.cursor.x, 942);
  craft.pointerDown({ x: 220, y: 200 });
  assert.equal(craft.held.part.id, 'plank-a');
  craft.handleControls(0.02, input.sampleCrafting(0));
  const heldAt = { ...craft.cursor };
  craft.pointerMove({ x: 500, y: 400 });
  assert.ok(
    Math.hypot(craft.cursor.x - heldAt.x, craft.cursor.y - heldAt.y) < 1e-8,
    'first mouse sample preserves the held cursor position',
  );
  craft.pointerMove({ x: 505, y: 400 });
  assert.ok(Math.abs(craft.cursor.x - heldAt.x - 5) < 1e-8);
});

test('held A yields a single edge and other controllers cannot act', (t) => {
  const a = simulatedPad(3),
    b = simulatedPad(7, 'Sony DualSense'),
    input = manager(t, [a, b]);
  input.assignments = [3, 7];
  const craft = open();
  b.buttons[0].pressed = true;
  craft.handleControls(0.01, input.sampleCrafting(1));
  assert.equal(craft.held, null);
  a.buttons[0].pressed = true;
  craft.handleControls(0.01, input.sampleCrafting(0));
  assert.equal(craft.held.part.id, 'plank-a');
  assert.equal(input.sampleCrafting(0).primary, false);
});

test('keyboard input respects the owning layout and mixed-controller assignments', (t) => {
  const pad = simulatedPad(3),
    input = manager(t, [pad]);
  input.assignments = [3, null];
  input.keys.add('KeyD');
  input.pressed.add('KeyE');
  assert.equal(input.sampleCrafting(1).x, 0);
  assert.equal(input.sampleCrafting(1).primary, false);
  input.keys.add('ArrowRight');
  input.keys.add('ArrowUp');
  input.pressed.add('Enter');
  const command = input.sampleCrafting(1);
  assert.equal(command.x, 1);
  assert.equal(command.y, -1);
  assert.equal(command.primary, true);
  input.pressed.add('Backspace');
  assert.equal(input.sampleCrafting(1).cancel, true);
});

test('invalid hammer action has no progress; impact target remains fixed if the cursor moves', () => {
  const craft = readyHammer();
  craft.pointerDown(HAMMER_STORAGE);
  settleHammer(craft);
  craft.pointerDown({ x: 220, y: 220 });
  craft.update(0.4);
  assert.ok(craft.nails.every((p) => p.hits === 0));
  const nail = craft.nails[0];
  craft.pointerDown(hammerActionPoint(craft.hammer));
  craft.pointerMove({ x: 600, y: 400 });
  craft.update(0.16);
  assert.equal(nail.hits, 0);
  craft.update(0.02);
  assert.equal(nail.hits, 1);
  craft.update(0.5);
  assert.equal(nail.hits, 1);
});

test('gamepad A does not repeat a hammer stroke when held through a complete animation', (t) => {
  const pad = simulatedPad(3),
    input = manager(t, [pad]);
  input.assignments = [3, null];
  const craft = readyHammer();
  craft.pointerDown(HAMMER_STORAGE);
  settleHammer(craft);
  craft.pointerMove(hammerActionPoint(craft.hammer));
  pad.buttons[0].pressed = true;
  for (let i = 0; i < 150; i++) {
    craft.handleControls(1 / 120, input.sampleCrafting(0));
    craft.update(1 / 120);
  }
  assert.equal(craft.nails[0].hits, 1);
});

test('two simulated controllers complete every crafting step, twelve impacts, plank placement and partner crossing through real input', (t) => {
  const a = simulatedPad(3),
    b = simulatedPad(7, 'Sony DualSense'),
    input = manager(t, [a, b]);
  input.assignments = [3, 7];
  const stage = new Stage2(CHARACTERS.slice(0, 2));
  Object.assign(stage.players[0], { x: 620, y: 531 - stage.players[0].h, grounded: true });
  Object.assign(stage.players[1], { x: 350, y: 561 - stage.players[1].h, grounded: true });
  const pilot = new CraftingPilot(a, b),
    phases = new Set();
  for (let frame = 0; frame < 18000 && !pilot.done; frame++) {
    pilot.update(stage);
    stage.players.forEach((p) => (p.inputMethod = input.methodFor(p.id)));
    const actions = input.sample();
    if (stage.crafting.busy)
      actions[stage.crafting.owner].crafting = input.sampleCrafting(stage.crafting.owner);
    stage.update(1 / 120, actions);
    input.endFrame();
    phases.add(stage.crafting.state);
  }
  assert.equal(
    pilot.done,
    true,
    JSON.stringify({
      state: stage.plank.state,
      auto: stage.plank.auto,
      thanked: stage.plank.thanked,
      players: stage.players.map((p) => ({ x: p.x, y: p.y, grounded: p.grounded })),
    }),
  );
  for (const phase of ['intro', 'planks', 'connectors', 'nails', 'hammer', 'complete', 'delivered'])
    assert.ok(phases.has(phase));
  assert.deepEqual(
    stage.crafting.nails.map((p) => p.hits),
    [3, 3, 3, 3],
  );
  assert.equal(stage.plank.thanked, true);
  assert.equal(stage.plank.state, 'consumed');
  assert.equal(stage.plank.speech, null);
  assert.deepEqual(
    stage.health.map((h) => h.value),
    [4, 4],
  );
  assert.deepEqual(input.assignments, [3, 7]);
});

test('logical interface frame and cursor bounds remain consistent at desktop and smaller resolutions', () => {
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [1280, 720],
    [900, 600],
    [640, 480],
  ]) {
    const frame = benchFrame({ width, height });
    assert.ok(frame.x > 0 && frame.y > 0);
    assert.ok(frame.x + 960 * frame.scale < width);
    assert.ok(frame.y + 500 * frame.scale < height);
    const ctx = ctxRecorder(),
      craft = open();
    craft.cursor = { x: 942, y: 472 };
    drawCrafting(ctx, craft, { width, height });
    assert.ok(ctx.calls.some(([name, scale]) => name === 'scale' && scale === frame.scale));
  }
});

test('the full build and crossing also work using only the two assigned keyboard layouts', (t) => {
  const input = manager(t, []),
    a = simulatedPad(3),
    b = simulatedPad(7);
  input.assignments = [null, null];
  const stage = new Stage2(CHARACTERS.slice(0, 2));
  Object.assign(stage.players[0], { x: 620, y: 531 - stage.players[0].h, grounded: true });
  Object.assign(stage.players[1], { x: 350, y: 561 - stage.players[1].h, grounded: true });
  const pilot = new CraftingPilot(a, b);
  for (let frame = 0; frame < 18000 && !pilot.done; frame++) {
    pilot.update(stage);
    input.keys.clear();
    if (a.axes[0] > 0) input.keys.add('KeyD');
    else if (a.axes[0] < 0) input.keys.add('KeyA');
    if (a.axes[1] > 0) input.keys.add('KeyS');
    else if (a.axes[1] < 0) input.keys.add('KeyW');
    if (a.buttons[0].pressed || a.buttons[2].pressed) input.pressed.add('KeyE');
    if (b.axes[0] > 0) input.keys.add('ArrowRight');
    if (b.buttons[0].pressed) input.pressed.add('ArrowUp');
    stage.players.forEach((p) => (p.inputMethod = input.methodFor(p.id)));
    const actions = input.sample();
    if (stage.crafting.busy)
      actions[stage.crafting.owner].crafting = input.sampleCrafting(stage.crafting.owner);
    stage.update(1 / 120, actions);
    input.endFrame();
  }
  assert.equal(pilot.done, true);
  assert.equal(stage.plank.thanked, true);
  assert.deepEqual(
    stage.crafting.nails.map((nail) => nail.hits),
    [3, 3, 3, 3],
  );
});

test('closing before impact cancels a stroke, and a different player cannot close the owned workbench', () => {
  const craft = readyHammer();
  craft.pointerDown(HAMMER_STORAGE);
  settleHammer(craft);
  craft.pointerDown({ x: craft.nails[0].target.x, y: nailHead(craft.nails[0]) });
  craft.handleControls(0.01, { player: 1, method: { type: 'controller' }, close: true });
  assert.equal(craft.visible, true);
  craft.update(0.1);
  craft.close();
  craft.update(1);
  assert.equal(craft.nails[0].hits, 0);
  assert.equal(craft.hammer.strike, null);
});
