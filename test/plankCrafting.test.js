import { hammerActionPoint } from '../src/stages/stage02/crafting/hammerInteraction.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage2 } from '../src/stages/stage02/stage02.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { preloadImage } from '../src/entities/player/characterAssets.js';
import { LAND, WORLD } from '../src/stages/stage02/stage02Layout.js';
import { PlankCrafting } from '../src/stages/stage02/crafting/plankCrafting.js';
import {
  HAMMER_HOME,
  MATERIAL_POSES,
  CLOSE,
  nailHead,
  benchFrame,
} from '../src/stages/stage02/crafting/craftingConfig.js';
import { CRAFT_ASSETS, drawCraftAsset } from '../src/stages/stage02/crafting/craftingAssets.js';
import { drawCrafting, drawMaterials } from '../src/stages/stage02/crafting/craftingView.js';
import { craftingPoint, bindCraftingInput } from '../src/ui/craftingInput.js';
import { idle } from '../test-support/stage.js';
import { placeCraftPart, solveCraft, settleHammer } from '../test-support/crafting.js';

const create = () => new Stage2(CHARACTERS.slice(0, 2));
const actions = () => [idle(), idle()];
function begin(stage, id = 0) {
  const player = stage.players[id];
  Object.assign(player, { x: 620, y: LAND.lower.y - player.h, grounded: true });
  const inputs = actions();
  inputs[id].interact = true;
  stage.update(1 / 120, inputs);
  assert.equal(stage.crafting.state, 'intro');
  for (let i = 0; i < 210; i++) stage.update(1 / 120, actions());
  return stage.crafting;
}
function hammerPhase() {
  const stage = create(),
    craft = begin(stage);
  for (const phase of ['planks', 'connectors', 'nails'])
    for (const part of craft.parts.filter((p) => p.phase === phase)) placeCraftPart(craft, part);
  return { stage, craft };
}

test('discovery has exclusive ownership, faces the boards, shows dialogue before opening and freezes only the crafter', () => {
  const stage = create(),
    player = stage.players[0];
  assert.equal(stage.plank.state, 'materials');
  assert.equal(stage.plank.canPickUp(player), false);
  stage.update(1 / 120, [{ ...idle(), interact: true }, idle()]);
  assert.equal(stage.crafting.state, 'available');
  Object.assign(player, { x: 620, y: LAND.lower.y - player.h, facing: -1 });
  stage.update(1 / 120, [{ ...idle(), interact: true, move: -1 }, idle()]);
  assert.equal(stage.crafting.owner, 0);
  assert.equal(player.facing, 1);
  assert.equal(stage.crafting.visible, false);
  assert.equal(stage.crafting.open(stage.players[1]), false);
  const x = player.x,
    partnerX = stage.players[1].x;
  for (let i = 0; i < 210; i++)
    stage.update(1 / 120, [
      { ...idle(), move: 1, jump: true, interact: true },
      { ...idle(), move: -1 },
    ]);
  assert.equal(player.x, x);
  assert.ok(stage.players[1].x < partnerX);
  assert.equal(stage.crafting.visible, true);
  assert.equal(stage.crafting.state, 'planks');
  assert.equal(stage.plank.state, 'materials');
  assert.equal(stage.plank.carrier, null);
});

test('dragging has offset, tolerance, locked placement and invalid drops give no progress', () => {
  const stage = create(),
    craft = begin(stage);
  const [a, b] = craft.parts;
  const home = { x: a.x, y: a.y };
  craft.pointerDown({ x: a.x + 10, y: a.y });
  craft.pointerMove({ x: 200, y: 200 }, 1);
  assert.equal(a.x, 190);
  craft.pointerUp();
  assert.equal(craft.drag.part, a);
  craft.pointerDown({ x: 200, y: 200 });
  assert.equal(a.placed, false);
  craft.cancelPointer();
  assert.deepEqual({ x: a.x, y: a.y }, home);
  placeCraftPart(craft, a, { x: a.target.x + 30, y: a.target.y });
  assert.equal(a.placed, true);
  assert.equal(a.x, a.target.x);
  assert.ok(a.feedback > 0);
  craft.pointerDown(a.target);
  assert.equal(craft.drag, null);
  assert.equal(craft.state, 'planks');
  placeCraftPart(craft, b);
  assert.equal(craft.state, 'connectors');
  const nail = craft.nails[0];
  craft.pointerDown(nail.home);
  assert.equal(craft.drag, null, 'future components cannot be used early');
});

test('connectors precede nails and nails can choose any unoccupied hole without duplicates', () => {
  const stage = create(),
    craft = begin(stage);
  for (const part of craft.parts.filter((p) => p.phase === 'planks')) placeCraftPart(craft, part);
  for (const part of craft.parts.filter((p) => p.phase === 'connectors'))
    placeCraftPart(craft, part);
  assert.equal(craft.state, 'nails');
  const [a, b, c, d] = craft.nails;
  const target = { ...b.target };
  placeCraftPart(craft, a, target);
  assert.deepEqual(a.target, target);
  assert.equal(a.placed, true);
  assert.notDeepEqual(b.target, a.target);
  placeCraftPart(craft, b, target);
  assert.equal(b.placed, false);
  craft.cancelPointer();
  placeCraftPart(craft, b);
  placeCraftPart(craft, c);
  placeCraftPart(craft, d);
  assert.equal(new Set(craft.nails.map((n) => `${n.target.x},${n.target.y}`)).size, 4);
  assert.equal(craft.state, 'hammer');
  assert.ok(craft.nails.every((n) => n.hits === 0));
});

test('moving a held hammer never drives nails; only an action starts a timed strike', () => {
  const { craft } = hammerPhase();
  const nail = craft.nails[0],
    point = { x: nail.target.x, y: nailHead(nail) };
  craft.pointerDown({ x: HAMMER_HOME.x, y: HAMMER_HOME.y + 30 });
  settleHammer(craft);
  for (let i = 0; i < 30; i++) craft.pointerMove({ x: point.x, y: point.y + i - 15 });
  assert.equal(nail.hits, 0);
  craft.pointerDown(hammerActionPoint(craft.hammer));
  assert.ok(craft.hammer.strike);
  assert.equal(nail.hits, 0);
  craft.update(0.1);
  assert.equal(nail.hits, 0);
  craft.update(0.08);
  assert.equal(nail.hits, 1);
});

test('each nail needs three actions with impact feedback, no overlap and no over-hammering', () => {
  const { craft } = hammerPhase(),
    nail = craft.nails[0];
  craft.pointerDown({ x: HAMMER_HOME.x, y: HAMMER_HOME.y + 30 });
  settleHammer(craft);
  for (let i = 1; i <= 3; i++) {
    const point = hammerActionPoint(craft.hammer);
    craft.pointerDown(point);
    const strike = craft.hammer.strike;
    craft.pointerDown(point);
    assert.equal(craft.hammer.strike, strike);
    craft.update(0.18);
    assert.equal(nail.hits, i);
    assert.ok(nail.impact > 0 && craft.particles.length >= 7);
    settleHammer(craft);
  }
  craft.pointerDown({ x: nail.target.x, y: nailHead(nail) });
  craft.update(0.35);
  assert.equal(nail.hits, 3);
  assert.ok(craft.nails.slice(1).every((n) => n.hits === 0));
  assert.equal(craft.state, 'hammer');
});

test('closing saves placements, cancels drags, allows a partner to resume without repeating dialogue', () => {
  const stage = create(),
    craft = begin(stage);
  placeCraftPart(craft, craft.parts[0]);
  const b = craft.parts[1];
  craft.pointerDown(b.home);
  craft.pointerMove({ x: 300, y: 300 }, 100);
  craft.pointerDown({ x: CLOSE.x + 5, y: CLOSE.y + 5 });
  assert.equal(craft.visible, false);
  assert.equal(craft.drag, null);
  assert.equal(craft.parts[0].placed, true);
  assert.equal(b.x, b.home.x);
  assert.equal(craft.open(stage.players[1]), true);
  assert.equal(craft.visible, true);
  assert.equal(craft.state, 'planks');
  assert.equal(craft.owner, 1);
});

test('local respawn keeps crafting progress, including individual nail depths, and full reset removes it', () => {
  const { stage, craft } = hammerPhase();
  const nail = craft.nails[0];
  craft.pointerDown({ x: HAMMER_HOME.x, y: HAMMER_HOME.y + 30 });
  settleHammer(craft);
  craft.pointerDown(hammerActionPoint(craft.hammer));
  craft.update(0.18);
  stage.respawn(stage.players[0]);
  assert.equal(craft.visible, false);
  assert.equal(nail.hits, 1);
  assert.equal(craft.hammer.selected, false);
  assert.equal(stage.health[0].value, 3);
  assert.equal(craft.open(stage.players[1]), true);
  assert.equal(craft.state, 'hammer');
  stage.reset();
  assert.notEqual(stage.crafting, craft);
  assert.equal(stage.crafting.state, 'available');
  assert.ok(stage.crafting.parts.every((p) => !p.placed));
  assert.equal(stage.plank.state, 'materials');
});

test('completion shows success before transferring the crossing planks and cannot be triggered early', () => {
  const stage = create(),
    craft = begin(stage);
  for (let i = 0; i < 360; i++) stage.update(1 / 120, actions());
  assert.equal(stage.plank.state, 'materials');
  solveCraft(craft);
  assert.equal(craft.visible, true);
  assert.equal(stage.plank.carrier, null);
  for (let i = 0; i < 60; i++) stage.update(1 / 120, actions());
  assert.equal(stage.plank.carrier, null);
  for (let i = 0; i < 120; i++) stage.update(1 / 120, actions());
  assert.equal(craft.state, 'delivered');
  assert.equal(craft.visible, false);
  assert.equal(stage.plank.carrier, 0);
  assert.equal(stage.plank.state, 'auto-carry');
  assert.equal(craft.open(stage.players[1]), false);
});

function drawingContext() {
  const calls = [];
  const ctx = new Proxy(
    { globalAlpha: 1, calls, canvas: WORLD },
    {
      get(target, key) {
        if (key in target) return target[key];
        return (...args) => {
          calls.push([key, ...args]);
        };
      },
    },
  );
  return ctx;
}
test('materials have separate rotations and fit above the ground outside the stone wall', () => {
  assert.notEqual(MATERIAL_POSES[0].angle, MATERIAL_POSES[1].angle);
  for (const pose of MATERIAL_POSES) {
    const reachX =
      Math.abs((Math.cos(pose.angle) * pose.w) / 2) + Math.abs((Math.sin(pose.angle) * pose.h) / 2);
    const reachY =
      Math.abs((Math.sin(pose.angle) * pose.w) / 2) + Math.abs((Math.cos(pose.angle) * pose.h) / 2);
    assert.ok(pose.x + reachX < LAND.nearBank.x);
    assert.ok(pose.y + reachY <= LAND.lower.y + 2);
  }
  const ctx = drawingContext();
  drawMaterials(ctx);
  assert.equal(ctx.calls.filter(([name]) => name === 'rotate').length, 2);
});

test('every overlay phase renders without characters and all step titles and success text are present', () => {
  const stage = create(),
    craft = begin(stage);
  for (const state of ['planks', 'connectors', 'nails', 'hammer', 'complete']) {
    craft.state = state;
    craft.opacity = 1;
    const ctx = drawingContext();
    drawCrafting(ctx, craft, WORLD);
    const text = ctx.calls.filter(([name]) => name === 'fillText').map(([, value]) => value);
    assert.ok(text.includes(state === 'complete' ? 'Oversteekplanken klaar' : 'Oversteekplanken'));
    assert.equal(
      text.some((value) => /Klik|Cursor|Sluiten|HAMER|SPIJKERS/.test(value)),
      false,
    );
    assert.equal(
      ctx.calls.some(([name]) => name === 'drawPlayer'),
      false,
    );
  }
  const frame = benchFrame(WORLD);
  assert.equal((960 * frame.scale) / WORLD.width, 0.78);
  assert.ok((500 * frame.scale) / WORLD.height < 0.8);
});

test('replacement images use the asset manager and never alter placement bounds', async (t) => {
  const ctx = drawingContext();
  for (const kind of Object.keys(CRAFT_ASSETS)) drawCraftAsset(ctx, kind, 100, 100, 80, 40);
  assert.ok(ctx.calls.some(([name]) => name === 'fillRect'));
  assert.equal(Object.keys(CRAFT_ASSETS).length, 8);
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'Image');
  t.after(() => {
    if (saved) Object.defineProperty(globalThis, 'Image', saved);
    else delete globalThis.Image;
  });
  Object.defineProperty(globalThis, 'Image', {
    configurable: true,
    value: class {
      naturalWidth = 490;
      naturalHeight = 224;
      set src(path) {
        this.path = path;
        this.onload();
      }
    },
  });
  const craft = new PlankCrafting(),
    bounds = JSON.stringify(craft.parts);
  const image = await preloadImage(CRAFT_ASSETS.plankA);
  ctx.calls.length = 0;
  drawCraftAsset(ctx, 'plankA', 100, 100, 245, 112);
  assert.deepEqual(
    ctx.calls.find(([name]) => name === 'drawImage'),
    ['drawImage', image, 0, 0, 490, 224, -122.5, -56, 245, 112],
  );
  assert.equal(JSON.stringify(craft.parts), bounds);
});

test('pointer mapping is independent of viewport scale and canvas position', () => {
  const frame = benchFrame(WORLD),
    target = { x: 338, y: 253 };
  for (const scale of [0.4, 0.75, 1.5]) {
    const canvas = {
      width: WORLD.width,
      height: WORLD.height,
      getBoundingClientRect: () => ({
        left: 80,
        top: 35,
        width: WORLD.width * scale,
        height: WORLD.height * scale,
      }),
    };
    const point = craftingPoint(canvas, {
      clientX: 80 + (frame.x + target.x * frame.scale) * scale,
      clientY: 35 + (frame.y + target.y * frame.scale) * scale,
    });
    assert.ok(Math.abs(point.x - target.x) < 1e-8 && Math.abs(point.y - target.y) < 1e-8);
  }
});

test('canvas input consumes overlay events, ignores pause, releases capture and removes every listener', () => {
  function surface() {
    const handlers = new Map();
    return {
      handlers,
      addEventListener(type, fn) {
        handlers.set(type, fn);
      },
      removeEventListener(type) {
        handlers.delete(type);
      },
    };
  }
  const canvas = {
    ...surface(),
    width: 1200,
    height: 660,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1200, height: 660 }),
    setPointerCapture() {},
    hasPointerCapture() {
      return true;
    },
    releasePointerCapture() {},
  };
  const target = surface(),
    stage = create(),
    craft = begin(stage);
  let playing = true,
    cleared = 0,
    consumed = 0;
  const binding = bindCraftingInput(
    canvas,
    () => stage,
    () => playing,
    () => cleared++,
    target,
  );
  const frame = benchFrame(WORLD),
    part = craft.parts[0];
  const event = {
    pointerId: 1,
    button: 0,
    timeStamp: 10,
    clientX: frame.x + part.x * frame.scale,
    clientY: frame.y + part.y * frame.scale,
    preventDefault() {
      consumed++;
    },
    stopImmediatePropagation() {},
  };
  canvas.handlers.get('pointerdown')(event);
  assert.equal(craft.drag.part, part);
  assert.equal(cleared, 1);
  canvas.handlers.get('pointercancel')(event);
  assert.equal(craft.drag, null);
  playing = false;
  canvas.handlers.get('pointerdown')(event);
  assert.equal(craft.drag, null);
  playing = true;
  target.handlers.get('keydown')({ ...event, code: 'Escape' });
  assert.equal(craft.visible, false);
  assert.ok(consumed >= 2);
  binding.destroy();
  assert.equal(canvas.handlers.size + target.handlers.size, 0);
});

test('two simultaneous fatal health states replace the whole crafting model exactly once', () => {
  const stage = create(),
    craft = begin(stage);
  placeCraftPart(craft, craft.parts[0]);
  stage.health.forEach((health) => (health.value = 1));
  stage.players.forEach((player, id) => {
    player.y = 700;
    stage.sinking[id] = { at: stage.time, x: player.x };
  });
  stage.update(1 / 120, actions());
  assert.notEqual(stage.crafting, craft);
  assert.equal(stage.plank.state, 'materials');
  assert.equal(stage.crafting.state, 'available');
  assert.deepEqual(
    stage.health.map((h) => h.value),
    [4, 4],
  );
});

test('model can be created without browser globals or installed dependencies', () => {
  assert.equal(new PlankCrafting().state, 'available');
});
