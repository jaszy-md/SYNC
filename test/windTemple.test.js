import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage2 } from '../src/stages/stage02/stage02.js';
import { LAND, WIND_TEMPLE } from '../src/stages/stage02/stage02Layout.js';
import { AGILITY, STRENGTH } from '../src/stages/stage02/powers/ancientEnergy.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { idle } from '../test-support/stage.js';
import { TOOLS, UNCLOG } from '../src/stages/stage02/windTemple/unclogTask.js';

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
const shaftX = WIND_TEMPLE.shaft.x + WIND_TEMPLE.shaft.w / 2;

function walkTo(stage, id, x, extra = {}) {
  for (let t = 0; t < 6; t += STEP) {
    const player = stage.players[id];
    const dx = x - center(player);
    if (Math.abs(dx) < 3 && player.grounded) return;
    step(stage, (i) => (i === id ? { move: Math.sign(dx), ...extra } : {}));
  }
}

// Plays the unclog window: Strength works the rope, Agility picks the tool and works.
function unclog(stage) {
  const task = stage.temple.unclog;
  walkTo(stage, STRENGTH, shaftX);
  press(stage, STRENGTH);
  assert.equal(task.visible, true);
  for (let t = 0; t < 40 && task.visible; t += STEP) {
    const target = task.blocker ? task.blocker.depth : 0;
    const dy = target - task.rope;
    const tool = task.blocker ? TOOLS.indexOf(task.blocker.tool) : task.tool;
    const toolMove = tool === task.tool || task.lastMove ? 0 : 1;
    step(stage, (id) =>
      id === STRENGTH
        ? { crouch: dy > 2, up: dy < -2 }
        : { move: toolMove, interactHeld: Math.abs(dy) <= 2 && !toolMove },
    );
  }
  assert.equal(task.done, true);
  run(stage, 1.2);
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
  const vent = WIND_TEMPLE.vents[0].current;
  for (const id of [STRENGTH, AGILITY]) {
    walkTo(stage, id, vent.x + vent.w / 2);
    run(stage, 1);
    assert.ok(on(stage.players[id], LAND.nearBank), `player ${id} lifted at full size`);
  }
});

test('the clogged shaft blows nothing; only Strength turns the valve once it is clear', () => {
  const stage = atBank();
  assert.equal(stage.temple.activeVent, null);
  walkTo(stage, AGILITY, WIND_TEMPLE.rune.x + 12);
  press(stage, STRENGTH);
  unclog(stage);
  assert.equal(stage.temple.activeVent, 0);
  walkTo(stage, AGILITY, shaftX);
  press(stage, AGILITY);
  run(stage, 1);
  assert.equal(stage.temple.activeVent, 0);
  press(stage, STRENGTH);
  run(stage, 1);
  assert.equal(stage.temple.activeVent, 1);
  walkTo(stage, STRENGTH, WIND_TEMPLE.rune.x + 12);
  press(stage, STRENGTH);
  run(stage, 1);
  assert.equal(stage.temple.size.phase, 'normal');
});

test('a clog only gives way with the right tool and a still rope; closing keeps progress', () => {
  const stage = atBank();
  const task = stage.temple.unclog;
  walkTo(stage, STRENGTH, shaftX);
  press(stage, STRENGTH);
  const first = UNCLOG.clogs[0];
  run(stage, first.depth / UNCLOG.ropeSpeed + 0.5, (id) =>
    id === STRENGTH ? { crouch: true } : {},
  );
  assert.ok(task.inZone);
  // Wrong tool: nothing happens.
  task.tool = (TOOLS.indexOf(first.tool) + 1) % TOOLS.length;
  run(stage, 1, (id) => (id === AGILITY ? { interactHeld: true } : {}));
  assert.equal(task.clogs[0].progress, 0);
  // Right tool but the rope keeps moving: still nothing.
  task.tool = TOOLS.indexOf(first.tool);
  run(stage, 1, (id) =>
    id === AGILITY
      ? { interactHeld: true }
      : {
          up: Math.floor(stage.time * 10) % 2 === 0,
          crouch: Math.floor(stage.time * 10) % 2 === 1,
        },
  );
  assert.ok(task.clogs[0].progress < 0.2);
  run(stage, 0.3, (id) => (id === STRENGTH ? { crouch: true } : {}));
  run(stage, 2, (id) => (id === AGILITY ? { interactHeld: true } : {}));
  assert.equal(task.clogs[0].cleared, true);
  run(stage, 1.1, (id) => (id === AGILITY ? { crouch: true } : {}));
  assert.equal(task.visible, false);
  walkTo(stage, AGILITY, shaftX);
  press(stage, AGILITY);
  assert.equal(task.visible, true);
  assert.equal(task.clogs[0].cleared, true);
});

test('full Windtempel route: wind A -> B -> temple, lier hauls Strength, portal completes Task 02', () => {
  const stage = atBank();
  const { temple } = stage;
  unclog(stage);
  const agile = () => stage.players[AGILITY];
  const strong = () => stage.players[STRENGTH];
  // Step 1: shrink at the rune and ride the feather vent up to ledge A.
  walkTo(stage, AGILITY, WIND_TEMPLE.rune.x + 12);
  press(stage, AGILITY);
  run(stage, 0.6);
  assert.equal(temple.size.phase, 'small');
  walkTo(stage, AGILITY, 788);
  run(stage, 1.4);
  assert.ok(feet(agile()) <= WIND_TEMPLE.ledgeA.y);
  walkTo(stage, AGILITY, 740);
  assert.ok(on(agile(), WIND_TEMPLE.ledgeA));
  // Step 2: Strength turns the valve to the wave mask.
  walkTo(stage, STRENGTH, shaftX);
  press(stage, STRENGTH);
  run(stage, 1);
  assert.equal(temple.activeVent, 1);
  walkTo(stage, AGILITY, 760);
  run(stage, 0.5, (id) => (id === AGILITY ? { move: 1, jump: true } : {}));
  run(stage, 1.6);
  walkTo(stage, AGILITY, 950);
  assert.ok(on(agile(), WIND_TEMPLE.ledgeB), 'Agility reaches ledge B');
  // Step 3: one more turn to the sun mask carries Agility onto the temple ledge.
  press(stage, STRENGTH);
  run(stage, 1);
  assert.equal(temple.activeVent, 2);
  run(stage, 1.5, (id) => (id === AGILITY ? { move: 1 } : {}));
  run(stage, 1.2);
  assert.ok(on(agile(), WIND_TEMPLE.ledge), 'Agility reaches the temple ledge');
  assert.equal(temple.size.phase, 'normal');
  // Step 4: up onto the beam and lower the long vine.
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
  assert.equal(stage.complete, false);
});

test('Strength cannot climb the temple without the vine', () => {
  const stage = atBank();
  walkTo(stage, STRENGTH, 730);
  step(stage, (id) => (id === STRENGTH ? { jump: true } : {}));
  run(stage, 1);
  assert.ok(feet(stage.players[STRENGTH]) >= LAND.nearBank.y - 1);
  assert.ok(!on(stage.players[STRENGTH], WIND_TEMPLE.ledgeA));
});

test('a fall into the chasm always leads to the secret task, also with the partner up in the temple; progress stays', () => {
  const stage = atBank();
  Object.assign(stage.temple, { unclogged: true, valve: { index: 1, from: 1, t: 1 } });
  const agile = stage.players[AGILITY];
  stage.temple.size.phase = 'small';
  Object.assign(agile, { x: 720, y: WIND_TEMPLE.ledgeA.y - 22, w: 11, h: 22, sizeScale: 0.4 });
  run(stage, 0.3);
  assert.ok(on(agile, WIND_TEMPLE.ledgeA));
  // Strength walks off the bank into the chasm while Agility waits on ledge A.
  stage.temple.valve = { index: 2, from: 2, t: 1 };
  run(stage, 1.5, (id) => (id === STRENGTH ? { move: 1 } : {}));
  run(stage, 4);
  assert.equal(stage.section, 'gate');
  stage.returnToBridge('left');
  assert.equal(stage.section, 'crossing');
  assert.equal(stage.temple.valve.index, 2);
  assert.equal(stage.temple.unclogged, true);
  assert.equal(stage.temple.size.phase, 'normal');
});
