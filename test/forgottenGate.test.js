import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage2 } from '../src/stages/stage02/stage02.js';
import { CROSSING, GATE, LAND, WORLD } from '../src/stages/stage02/stage02Layout.js';
import { AGILITY, STRENGTH } from '../src/stages/stage02/powers/ancientEnergy.js';
import { SHRINK_SCALE } from '../src/stages/stage02/gate/forgottenGate.js';
import { overlaps } from '../src/core/physics/collision.js';
import { PLAYER_HEIGHT, PLAYER_WIDTH } from '../src/entities/player/playerConfig.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { idle } from '../test-support/stage.js';

const STEP = 1 / 120;
const run = (stage, seconds, inputFor = () => ({})) => {
  for (let t = 0; t < seconds; t += STEP)
    stage.update(
      STEP,
      stage.players.map((_, id) => ({ ...idle(), ...inputFor(id) })),
    );
};
const press = (stage, id, extra = {}) =>
  run(stage, STEP, (i) => (i === id ? { interact: true, interactHeld: true, ...extra } : {}));
const place = (player, x) =>
  Object.assign(player, { x, y: WORLD.trailY - player.h, vx: 0, vy: 0, grounded: true });
const finishOpening = (stage) => stage.opening?.update(99);

function atGate(characters = CHARACTERS.slice(0, 2)) {
  const stage = new Stage2(characters);
  stage.enterGate();
  finishOpening(stage);
  run(stage, 0.1);
  return stage;
}

test('intro grants both slot powers once; respawn keeps them and a full reset clears them', () => {
  const stage = new Stage2([CHARACTERS[5], CHARACTERS[0]]);
  assert.equal(stage.powers.granted, false);
  run(stage, 0.2, (id) => (id === STRENGTH ? { move: 1 } : {}));
  assert.equal(stage.energy.state, 'channel');
  run(stage, 2);
  assert.equal(stage.powers.granted, true);
  assert.equal(stage.talk.index, AGILITY);
  run(stage, 4);
  assert.equal(stage.energy.state, 'done');
  stage.respawn(stage.players[AGILITY]);
  run(stage, 1);
  assert.equal(stage.energy.state, 'done');
  assert.equal(stage.powers.granted, true);
  stage.reset();
  assert.equal(stage.powers.granted, false);
  assert.equal(stage.energy.state, 'dormant');
});

test('both players at the near-bank edge after Task 01 continue to the Forgotten Gate together', () => {
  const stage = new Stage2(CHARACTERS.slice(0, 2));
  const [a, b] = stage.players;
  const edge = CROSSING.left - a.w - 4;
  Object.assign(a, { x: edge, y: LAND.nearBank.y - a.h, grounded: true });
  run(stage, STEP);
  assert.equal(stage.section, 'crossing');
  Object.assign(b, { x: edge - 60, y: LAND.nearBank.y - b.h, grounded: true });
  Object.assign(a, { x: edge, y: LAND.nearBank.y - a.h, grounded: true });
  run(stage, 0.15, (id) => (id === 1 ? { move: 1 } : {}));
  assert.equal(stage.section, 'gate');
  assert.equal(stage.powers.granted, true);
  assert.equal(stage.players[0].x, GATE.spawn[0]);
});

test('only Player 2 moves the heavy block, with a smooth slide', () => {
  const stage = atGate();
  const [agile, strong] = stage.players;
  place(agile, GATE.block.x - agile.w - 2);
  place(strong, 300);
  press(stage, AGILITY);
  assert.equal(stage.gate.block.progress, 0);
  run(stage, 0.1);
  assert.ok(
    [stage.talk, ...stage.talkQueue].some((line) => line?.text === 'Dit is te zwaar voor mij...'),
  );
  place(agile, 200);
  place(strong, GATE.block.x - strong.w - 2);
  press(stage, STRENGTH);
  run(stage, 0.5);
  const midway = stage.gate.block.progress;
  assert.ok(midway > 0.2 && midway < 0.8);
  run(stage, 1);
  assert.equal(stage.gate.blockMoved, true);
  assert.ok(!overlaps(stage.players[STRENGTH], stage.gate.blockRect));
});

test('only Player 1 shrinks; hitbox scales around the feet and nobody else fits the tunnel', () => {
  const stage = atGate();
  stage.gate.block.progress = 1;
  const [agile, strong] = stage.players;
  place(strong, GATE.rune.x);
  press(stage, STRENGTH);
  assert.equal(stage.gate.size.phase, 'normal');
  // Player 2 cannot crawl through, even crouched and pushing into the opening.
  place(strong, GATE.tunnel.x - strong.w - 1);
  run(stage, 1, (id) => (id === STRENGTH ? { move: 1, crouch: true } : {}));
  assert.ok(strong.x + strong.w <= GATE.tunnel.x + 0.01);
  place(strong, 300);
  place(agile, GATE.rune.x);
  const feet = agile.y + agile.h;
  const center = agile.x + agile.w / 2;
  press(stage, AGILITY);
  run(stage, 0.6);
  assert.equal(stage.gate.size.phase, 'small');
  assert.ok(Math.abs(agile.h - PLAYER_HEIGHT * SHRINK_SCALE) < 1e-6);
  assert.ok(Math.abs(agile.w - PLAYER_WIDTH * SHRINK_SCALE) < 1e-6);
  assert.ok(Math.abs(agile.y + agile.h - feet) < 0.5);
  assert.ok(Math.abs(agile.x + agile.w / 2 - center) < 0.5);
  // Walk through and automatically grow back once fully out on the other side.
  run(stage, 2.5, (id) => (id === AGILITY ? { move: 1 } : {}));
  assert.ok(agile.x > GATE.tunnel.x + GATE.tunnel.w);
  run(stage, 0.8);
  assert.equal(stage.gate.size.phase, 'normal');
  assert.equal(agile.h, PLAYER_HEIGHT);
  assert.ok(!stage.gate.solids.some((solid) => overlaps(agile, solid)));
  // A return rune on this side prevents a softlock.
  place(agile, GATE.returnRune.x);
  press(stage, AGILITY);
  assert.equal(stage.gate.size.phase, 'shrinking');
});

test('the gate needs both mechanisms held together and stays open afterwards', () => {
  const stage = atGate();
  const [agile, strong] = stage.players;
  stage.gate.block.progress = 1;
  place(agile, GATE.lock.x);
  place(strong, GATE.lever.x);
  const hold = (ids) => (id) => (ids.includes(id) ? { interactHeld: true } : {});
  run(stage, 2, hold([STRENGTH]));
  assert.equal(stage.gate.door.state, 'locked');
  run(stage, 2, hold([AGILITY]));
  assert.equal(stage.gate.door.state, 'locked');
  // Different order and a short overlap are enough.
  run(stage, 0.3, hold([AGILITY]));
  run(stage, 0.6, hold([AGILITY, STRENGTH]));
  assert.equal(stage.gate.door.state, 'opening');
  assert.equal(stage.progress.task02, true);
  run(stage, 1);
  const partly = stage.gate.doorRect.h;
  assert.ok(partly > 0 && partly < GATE.door.h);
  run(stage, 2);
  assert.equal(stage.gate.door.state, 'open');
  assert.ok(!stage.gate.solids.some((solid) => solid.h === GATE.door.h && solid.x === GATE.door.x));
  run(stage, 1);
  assert.equal(stage.gate.door.state, 'open');
  // Player 2 can now walk through the opened gate.
  run(stage, 3, (id) => (id === STRENGTH ? { move: 1, jump: true } : {}));
  assert.ok(strong.x > GATE.pillarRight.x + GATE.pillarRight.w);
});

test('Player 1 cannot operate the heavy lever', () => {
  const stage = atGate();
  const [agile] = stage.players;
  place(agile, GATE.lever.x);
  run(stage, 1, (id) => (id === AGILITY ? { interact: true, interactHeld: true } : {}));
  assert.equal(stage.gate.lever.on, false);
});

test('intro shows Player 1 shrinking and growing back, and names each player button', () => {
  const stage = new Stage2(CHARACTERS.slice(0, 2));
  const agile = stage.players[AGILITY];
  let smallest = 1;
  for (let t = 0; t < 14; t += 0.1) {
    run(stage, 0.1);
    smallest = Math.min(smallest, agile.sizeScale ?? 1);
  }
  assert.ok(Math.abs(smallest - SHRINK_SCALE) < 1e-6);
  assert.equal(agile.sizeScale, undefined);
  assert.equal(agile.h, PLAYER_HEIGHT);
  const texts = [];
  const stage2 = new Stage2(CHARACTERS.slice(0, 2));
  for (let t = 0; t < 20; t += 0.1) {
    run(stage2, 0.1);
    if (stage2.talk && !texts.includes(stage2.talk.text)) texts.push(stage2.talk.text);
  }
  assert.ok(texts.filter((text) => text.includes('{button}')).length === 2);
});

test('a small Player 1 can grow back early at a rune', () => {
  const stage = atGate();
  stage.gate.block.progress = 1;
  const [agile] = stage.players;
  place(agile, GATE.rune.x);
  press(stage, AGILITY);
  run(stage, 0.6);
  assert.equal(stage.gate.size.phase, 'small');
  press(stage, AGILITY);
  run(stage, 0.6);
  assert.equal(stage.gate.size.phase, 'normal');
  assert.equal(agile.h, PLAYER_HEIGHT);
});

test('success lines show right after opening, even with pending hints', () => {
  const stage = atGate();
  const [agile, strong] = stage.players;
  stage.gate.block.progress = 1;
  place(agile, GATE.lock.x);
  place(strong, GATE.lever.x);
  run(stage, 3.2, () => ({ interactHeld: true }));
  assert.equal(stage.gate.door.state, 'open');
  assert.equal(stage.talk?.text, 'Het is gelukt!');
});
