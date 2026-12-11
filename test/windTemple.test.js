import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage2 } from '../src/stages/stage02/stage02.js';
import { LAND, WIND_TEMPLE } from '../src/stages/stage02/stage02Layout.js';
import { AGILITY, STRENGTH } from '../src/stages/stage02/powers/ancientEnergy.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { idle } from '../test-support/stage.js';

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
const slotX = (slot) => WIND_TEMPLE.sluices[slot].x + WIND_TEMPLE.sluices[slot].w / 2;

function walkTo(stage, id, x, extra = {}) {
  for (let t = 0; t < 6; t += STEP) {
    const player = stage.players[id];
    const dx = x - center(player);
    if (Math.abs(dx) < 3 && player.grounded) return;
    step(stage, (i) => (i === id ? { move: Math.sign(dx), ...extra } : {}));
  }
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

test('Agility alone cannot move the stones; Strength cannot shrink', () => {
  const stage = atBank();
  walkTo(stage, AGILITY, slotX(1));
  press(stage, AGILITY);
  run(stage, 1);
  assert.deepEqual(stage.temple.slots, WIND_TEMPLE.startStones);
  walkTo(stage, STRENGTH, WIND_TEMPLE.rune.x + 12);
  press(stage, STRENGTH);
  run(stage, 1);
  assert.equal(stage.temple.size.phase, 'normal');
});

test('full Windtempel route: wind A -> B -> temple, lier hauls Strength, portal completes Task 02', () => {
  const stage = atBank();
  const { temple } = stage;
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
  // Step 2: Strength slides the wave stone onto the feather sluice.
  walkTo(stage, STRENGTH, slotX(1));
  press(stage, STRENGTH);
  run(stage, 1);
  assert.equal(temple.activeVent, 1);
  walkTo(stage, AGILITY, 760);
  run(stage, 0.5, (id) => (id === AGILITY ? { move: 1, jump: true } : {}));
  run(stage, 1.6);
  walkTo(stage, AGILITY, 950);
  assert.ok(on(agile(), WIND_TEMPLE.ledgeB), 'Agility reaches ledge B');
  // Step 3: the sun stone moves next, the current carries Agility onto the temple ledge.
  walkTo(stage, STRENGTH, slotX(2));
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
  walkTo(stage, STRENGTH, WIND_TEMPLE.rope.x, { jump: true });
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
  stage.temple.slots = [0, null, 1];
  const agile = stage.players[AGILITY];
  stage.temple.size.phase = 'small';
  Object.assign(agile, { x: 720, y: WIND_TEMPLE.ledgeA.y - 22, w: 11, h: 22, sizeScale: 0.4 });
  run(stage, 0.3);
  assert.ok(on(agile, WIND_TEMPLE.ledgeA));
  // Strength walks off the bank into the chasm while Agility waits on ledge A.
  stage.temple.slots = [0, 1, null];
  run(stage, 1.5, (id) => (id === STRENGTH ? { move: 1 } : {}));
  run(stage, 4);
  assert.equal(stage.section, 'gate');
  stage.returnToBridge('left');
  assert.equal(stage.section, 'crossing');
  assert.deepEqual(stage.temple.slots, [0, 1, null]);
  assert.equal(stage.temple.size.phase, 'normal');
});
