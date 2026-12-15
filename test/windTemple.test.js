import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage2 } from '../src/stages/stage02/stage02.js';
import { LAND, WIND_TEMPLE } from '../src/stages/stage02/stage02Layout.js';
import { AGILITY, STRENGTH } from '../src/stages/stage02/powers/ancientEnergy.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { idle } from '../test-support/stage.js';
import { TOOL_SLOTS, TOOLS, UNCLOG } from '../src/stages/stage02/windTemple/unclogTask.js';

const STEP = 1 / 120;
const step = (stage, inputFor = () => ({})) =>
  stage.update(
    STEP,
    stage.players.map((_, id) => ({ ...idle(), ...inputFor(id) })),
  );
const run = (stage, seconds, inputFor) => {
  for (let t = 0; t < seconds; t += STEP) step(stage, inputFor);
};
const press = (stage, id) =>
  step(stage, (i) => (i === id ? { interact: true, interactHeld: true } : {}));
const center = (player) => player.x + player.w / 2;
const feet = (player) => player.y + player.h;
const on = (player, surface) =>
  player.grounded &&
  Math.abs(feet(player) - surface.y) <= 1 &&
  center(player) >= surface.x &&
  center(player) <= surface.x + surface.w;
const mouthX = WIND_TEMPLE.mouth.x + WIND_TEMPLE.mouth.w / 2;

function walkTo(stage, id, x, extra = {}) {
  for (let t = 0; t < 6; t += STEP) {
    const player = stage.players[id];
    const dx = x - center(player);
    if (Math.abs(dx) < 3 && player.grounded) return;
    step(stage, (i) => (i === id ? { move: Math.sign(dx), ...extra } : {}));
  }
}

function shrink(stage) {
  walkTo(stage, AGILITY, WIND_TEMPLE.rune.x + 12);
  press(stage, AGILITY);
  run(stage, 0.6);
  assert.equal(stage.temple.size.phase, 'small');
}

// Small Agility crouches on the pipe mouth; the rope animation plays and the window opens.
function enterPipe(stage) {
  shrink(stage);
  walkTo(stage, AGILITY, mouthX);
  step(stage, (id) => (id === AGILITY ? { crouch: true } : {}));
  for (let t = 0; t < 6 && !stage.temple.unclog.visible; t += STEP) step(stage);
  assert.equal(stage.temple.unclog.visible, true);
}

// The tool a blob needs right now: slime and dry crust want the spray, leaves and soaked crust the brush.
const toolFor = (blob) =>
  blob.kind === 'slime' || (blob.kind === 'crust' && blob.wet < 1) ? 'spray' : 'borstel';

// Plays the window: Strength works the rope, Agility aims, picks the right tool and works.
function playWindow(stage) {
  const task = stage.temple.unclog;
  for (let t = 0; t < 60 && task.visible; t += STEP) {
    const blocker = task.blocker;
    const dy = (blocker ? blocker.depth : 0) - task.rope;
    const blob = blocker?.blobs.find((b) => b.dirt > 0);
    const dx = blob ? blob.x - task.aim.x : 0;
    const dyAim = blob ? blob.y - task.aim.y : 0;
    const wrong = blob && TOOLS[task.tool] !== toolFor(blob);
    const aimed = Math.hypot(dx, dyAim) < 6;
    step(stage, (id) =>
      id === STRENGTH
        ? { crouch: dy > 2, up: dy < -2 }
        : {
            crafting: {
              x: Math.max(-1, Math.min(1, dx / 20)),
              y: Math.max(-1, Math.min(1, dyAim / 20)),
              cancel: !!wrong,
            },
            interactHeld: !!blob && aimed && Math.abs(dy) <= 2 && !wrong,
          },
    );
  }
  assert.equal(task.done, true);
  assert.equal(stage.temple.unclogged, true);
}

function atBank() {
  const stage = new Stage2(CHARACTERS.slice(0, 2));
  stage.devSkip('windtempel');
  stage.opening?.update(99);
  run(stage, 0.2);
  return stage;
}

test('only a shrunk Spirit of Agility rides the wind; Strength and full size stay grounded', () => {
  const stage = atBank();
  Object.assign(stage.temple, { unclogged: true });
  stage.temple.unclog.done = true;
  const vent = WIND_TEMPLE.vents[0].current;
  for (const id of [STRENGTH, AGILITY]) {
    walkTo(stage, id, vent.x + vent.w / 2);
    run(stage, 1);
    assert.ok(on(stage.players[id], LAND.nearBank), `player ${id} lifted at full size`);
  }
});

test('the ground pipe only opens for a small Agility and blows once clean; the wall pipe always blows', () => {
  const stage = atBank();
  const { temple } = stage;
  assert.equal(temple.blows(0), false);
  assert.equal(temple.blows(1), true);
  // Full size: crouching or jumping onto the mouth does not open anything.
  walkTo(stage, AGILITY, mouthX);
  run(stage, 0.3, (id) => (id === AGILITY ? { crouch: true } : {}));
  step(stage, (id) => (id === AGILITY ? { jump: true } : {}));
  run(stage, 1);
  assert.equal(temple.entry, null);
  assert.equal(temple.unclog.visible, false);
  enterPipe(stage);
  playWindow(stage);
  run(stage, 3);
  assert.equal(temple.blows(0), true);
});

test('wrong tool or a moving rope does nothing; spray soaks crust so the brush can scrub it', () => {
  const stage = atBank();
  enterPipe(stage);
  const task = stage.temple.unclog;
  const first = task.blocker;
  run(stage, first.depth / UNCLOG.ropeSpeed + 0.3, (id) =>
    id === STRENGTH ? { crouch: true } : {},
  );
  assert.ok(task.inZone);
  const crust = first.blobs.find((b) => b.kind === 'crust');
  const leaves = first.blobs.find((b) => b.kind === 'leaves');
  const hold = (blob, tool, seconds, strong = () => ({})) => {
    task.tool = TOOLS.indexOf(tool);
    Object.assign(task.aim, { x: blob.x, y: blob.y });
    run(stage, seconds, (id) =>
      id === AGILITY ? { crafting: { x: 0, y: 0 }, interactHeld: true } : strong(),
    );
  };
  hold(crust, 'borstel', 0.5);
  assert.equal(crust.dirt, 1);
  assert.equal(task.hint, 'Te hard. Eerst inweken met de spray.');
  hold(leaves, 'spray', 0.5);
  assert.equal(leaves.dirt, 1);
  // Strength keeps moving the rope: up first, then back down, never still.
  let frame = 0;
  hold(leaves, 'borstel', 0.5, () => {
    const odd = Math.floor(frame++ / 6) % 2 === 1;
    return { up: !odd, crouch: odd };
  });
  assert.equal(leaves.dirt, 1);
  run(stage, 0.3, (id) => (id === STRENGTH ? { crouch: true } : {}));
  hold(crust, 'spray', 1);
  assert.equal(crust.wet, 1);
  assert.equal(crust.dirt, 1);
  hold(crust, 'borstel', 1.5);
  assert.equal(crust.dirt, 0);
  // Q / B switches the tool.
  const before = task.tool;
  step(stage, (id) => (id === AGILITY ? { crafting: { x: 0, y: 0, cancel: true } } : {}));
  assert.equal(task.tool, (before + 1) % TOOLS.length);
});

test('full Windtempel route: ground pipe -> stepping stone -> wall pipe -> temple, lier hauls Strength, portal completes Task 02', () => {
  const stage = atBank();
  const { temple } = stage;
  const agile = () => stage.players[AGILITY];
  const strong = () => stage.players[STRENGTH];
  // Step 1: shrink, jump into the pipe, clean it; the breakthrough blows Agility up.
  enterPipe(stage);
  playWindow(stage);
  run(stage, 2.5);
  assert.ok(feet(agile()) <= WIND_TEMPLE.ledgeB.y);
  // Step 2: drift right onto the stepping stone.
  walkTo(stage, AGILITY, 880);
  assert.ok(on(agile(), WIND_TEMPLE.ledgeB), 'Agility reaches the stepping stone');
  // Step 3: off the end into the wall pipe's current, up and over to the temple ledge.
  run(stage, 0.6, (id) => (id === AGILITY ? { move: 1 } : {}));
  run(stage, 2);
  run(stage, 0.8, (id) => (id === AGILITY ? { move: 1 } : {}));
  run(stage, 1.2);
  assert.ok(on(agile(), WIND_TEMPLE.ledge), 'Agility reaches the temple ledge');
  assert.equal(temple.size.phase, 'normal');
  // Step 4: up onto the beam and lower the rope.
  walkTo(stage, AGILITY, 1075);
  run(stage, 0.6, (id) => (id === AGILITY ? { move: -1, jump: true } : {}));
  walkTo(stage, AGILITY, 838);
  assert.ok(on(agile(), WIND_TEMPLE.beam), 'Agility stands on the beam');
  press(stage, AGILITY);
  run(stage, 2.5);
  assert.equal(temple.rope.state, 'down');
  // Step 5: Strength grabs, Agility hauls.
  walkTo(stage, STRENGTH, WIND_TEMPLE.rope.x);
  run(stage, 0.8);
  press(stage, STRENGTH);
  assert.equal(temple.rope.occupant, STRENGTH);
  run(stage, 6, (id) => (id === AGILITY ? { interactHeld: true } : {}));
  assert.equal(temple.rope.occupant, null);
  assert.ok(on(strong(), WIND_TEMPLE.beam), 'Strength stands on the beam');
  // Step 6: both on the temple ledge open the portal; both step in.
  walkTo(stage, STRENGTH, 1100);
  walkTo(stage, AGILITY, 1120);
  run(stage, 0.1);
  assert.ok(temple.portalOpenAt !== null, 'portal opened');
  const portalX = WIND_TEMPLE.portal.x + WIND_TEMPLE.portal.w / 2;
  for (const id of [AGILITY, STRENGTH]) {
    walkTo(stage, id, portalX);
    press(stage, id);
  }
  assert.ok(temple.doneAt !== null);
  // The banner shows for a moment before the stage ends and the Stage 3 transition starts.
  assert.equal(stage.complete, false);
  run(stage, 2);
  assert.equal(stage.complete, true);
});

test('Strength cannot climb the temple without the rope', () => {
  const stage = atBank();
  walkTo(stage, STRENGTH, 730);
  step(stage, (id) => (id === STRENGTH ? { jump: true } : {}));
  run(stage, 1);
  assert.ok(feet(stage.players[STRENGTH]) >= LAND.nearBank.y - 1);
  assert.ok(!on(stage.players[STRENGTH], WIND_TEMPLE.ledgeB));
});

test('a fall into the chasm always leads to the secret task, also with the partner up in the temple; progress stays', () => {
  const stage = atBank();
  stage.temple.unclogged = true;
  stage.temple.unclog.done = true;
  const agile = stage.players[AGILITY];
  stage.temple.size.phase = 'small';
  Object.assign(agile, { x: 860, y: WIND_TEMPLE.ledgeB.y - 22, w: 11, h: 22, sizeScale: 0.4 });
  run(stage, 0.3);
  assert.ok(on(agile, WIND_TEMPLE.ledgeB));
  // Strength walks off the bank into the chasm while Agility waits on the stepping stone.
  run(stage, 1.5, (id) => (id === STRENGTH ? { move: 1 } : {}));
  run(stage, 4);
  assert.equal(stage.section, 'gate');
  stage.returnToBridge('left');
  assert.equal(stage.section, 'crossing');
  assert.equal(stage.temple.unclogged, true);
  assert.equal(stage.temple.size.phase, 'normal');
});

test('lier skip starts with a clean pipe and Agility on the temple ledge', () => {
  const stage = new Stage2(CHARACTERS.slice(0, 2));
  stage.devSkip('lier');
  stage.opening?.update(99);
  run(stage, 0.5);
  assert.equal(stage.temple.unclogged, true);
  assert.equal(stage.temple.unclog.visible, false);
  assert.ok(on(stage.players[AGILITY], WIND_TEMPLE.ledge));
});

test('Agility can use the mouse: click a tool slot, hold in the tunnel to aim and work', () => {
  const stage = atBank();
  enterPipe(stage);
  const task = stage.temple.unclog;
  assert.equal(task.plugs.length, 2);
  run(stage, task.blocker.depth / UNCLOG.ropeSpeed + 0.3, (id) =>
    id === STRENGTH ? { crouch: true } : {},
  );
  const leaves = task.blocker.blobs.find((b) => b.kind === 'leaves');
  const slot = TOOL_SLOTS[TOOLS.indexOf('borstel')];
  task.pointerDown({ x: slot.x + 10, y: slot.y + 10 });
  assert.equal(TOOLS[task.tool], 'borstel');
  assert.equal(task.pointerHeld, false);
  task.pointerDown({ x: leaves.x, y: leaves.y });
  run(stage, 1.5, (id) => (id === AGILITY ? { crafting: { x: 0, y: 0 } } : {}));
  assert.equal(leaves.dirt, 0);
  task.pointerUp();
  assert.equal(task.pointerHeld, false);
});
