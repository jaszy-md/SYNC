import { crossingGeometry } from '../src/stages/stage02/objects/plankConfig.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage2 } from '../src/stages/stage02/stage02.js';
import { LAND, QUICKSAND } from '../src/stages/stage02/stage02Layout.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { idle } from '../test-support/stage.js';
import { craftPlanks, solveCraft } from '../test-support/crafting.js';

const DT = 1 / 120;
const create = () => new Stage2(CHARACTERS.slice(0, 2));
function step(stage, id = 0, action = {}, frames = 1) {
  for (let i = 0; i < frames; i++)
    stage.update(
      DT,
      [0, 1].map((n) => (n === id ? { ...idle(), ...action } : idle())),
    );
}
function stand(player, x, surface) {
  Object.assign(player, { x, y: surface.y - player.h, vx: 0, vy: 0, grounded: true });
}
function cross(stage, id) {
  const player = stage.players[id];
  step(stage, id, { move: 1, jump: true });
  for (let i = 0; i < 160 && player.x < 628; i++) step(stage, id, { move: 1 });
  step(stage, id, {}, 15);
  assert.ok(player.grounded && player.x >= LAND.lower.x);
}
for (const helper of [0, 1])
  test(`player ${helper + 1} automatically carries and places planks; partner crosses and the attached assembly sinks safely`, () => {
    const stage = create(),
      partner = 1 - helper;
    stand(stage.players[partner], 350, LAND.low);
    craftPlanks(stage, helper);
    assert.equal(stage.plank.auto, null);
    assert.equal(stage.plank.carrier, null);
    const { crossing } = stage.plank;
    assert.ok(crossing.x < QUICKSAND.x && crossing.x + crossing.w > LAND.lower.x);
    assert.equal('support' in stage.plank, false);
    assert.equal(crossing.surfaceY(crossing.x) + 10, LAND.low.y);
    assert.equal(crossing.surfaceY(crossing.x + crossing.w) + 10, LAND.lower.y);
    assert.equal(stage.plank.thanked, false);
    cross(stage, partner);
    assert.equal(stage.plank.speech.index, partner);
    step(stage, helper, {}, 150);
    assert.equal(stage.plank.state, 'falling');
    assert.equal(stage.plank.solids.length, 0);
    step(stage, helper, {}, 80);
    assert.equal(stage.plank.state, 'sinking');
    assert.equal('fragments' in stage.plank, false);
    assert.equal(stage.plank.solids.length, 0);
    const before = stage.plank.pose.y;
    step(stage, helper, {}, 30);
    assert.ok(stage.plank.pose.y > before);
    step(stage, helper, {}, 260);
    assert.equal(stage.plank.state, 'consumed');
    assert.equal('fragments' in stage.plank, false);
    assert.equal(stage.plank.canPickUp(stage.players[helper]), false);
    assert.equal(stage.plank.interact(stage.players[helper]), false);
    assert.deepEqual(
      stage.health.map((h) => h.value),
      [4, 4],
    );
    assert.deepEqual(stage.sinking, [null, null]);
  });

test('auto sequence uses continuous physics, ignores owner actions and leaves the partner free', () => {
  const stage = create();
  stand(stage.players[0], 650, LAND.lower);
  stage.crafting.open(stage.players[0]);
  step(stage, 0, {}, 210);
  solveCraft(stage.crafting);
  let previous = stage.players[0].x;
  const seen = new Set();
  const partnerX = stage.players[1].x;
  for (let i = 0; i < 600; i++) {
    const auto = stage.plank.auto;
    stage.update(DT, [
      { ...idle(), move: 1, jump: true, interact: true },
      { ...idle(), move: 1 },
    ]);
    seen.add(stage.plank.state);
    if (auto)
      assert.ok(Math.abs(stage.players[0].x - previous) <= 1.01, 'no teleport or player steering');
    previous = stage.players[0].x;
    if (stage.plank.state === 'placed' && !stage.plank.auto) break;
  }
  assert.ok(seen.has('auto-carry') && seen.has('auto-place') && seen.has('placed'));
  assert.equal(stage.plank.auto, null);
  assert.ok(stage.players[1].x > partnerX);
  assert.ok(stage.players[0].x >= stage.plank.crossing.x + stage.plank.crossing.w);
});

test('all valid crafting start positions converge to the same crossing and full reset clears it', () => {
  for (const x of [594, 620, 660]) {
    const stage = create();
    stand(stage.players[0], x, LAND.lower);
    stage.crafting.open(stage.players[0]);
    step(stage, 0, {}, 210);
    solveCraft(stage.crafting);
    step(stage, 0, {}, 650);
    assert.equal(stage.plank.state, 'placed');
    assert.equal(stage.plank.auto, null);
    assert.equal(stage.plank.pose.x, crossingGeometry().pose.x);
    const old = stage.plank;
    stage.reset();
    assert.notEqual(stage.plank, old);
    assert.equal(stage.plank.state, 'materials');
    assert.equal(stage.plank.safeCheckpoint, false);
    assert.equal('fragments' in stage.plank, false);
  }
});

test('crossing is not consumed before a successful left-to-right trip', () => {
  const stage = create();
  craftPlanks(stage, 0);
  step(stage, 0, {}, 900);
  assert.equal(stage.plank.state, 'placed');
  assert.equal(stage.plank.thanked, false);
  stand(stage.players[1], 628, LAND.lower);
  step(stage, 1, {}, 300);
  assert.equal(stage.plank.state, 'placed');
  assert.equal(stage.plank.thanked, false);
});

test('collapse waits for grounded bank contacts and resets the wait if someone returns to the planks', () => {
  const stage = create();
  stand(stage.players[1], 350, LAND.low);
  craftPlanks(stage, 0);
  cross(stage, 1);
  const onPlanks = () =>
    Object.assign(stage.players[0], {
      x: 490,
      y: stage.plank.surfaceY(490 + stage.players[0].w / 2) - stage.players[0].h,
      grounded: true,
      vx: 0,
      vy: 0,
    });
  onPlanks();
  step(stage, 0, {}, 400);
  assert.equal(stage.plank.state, 'unstable');
  assert.equal(stage.plank.solids.length, 1);
  stand(stage.players[0], 628, LAND.lower);
  step(stage, 0, {}, 60);
  assert.equal(stage.plank.state, 'unstable');
  onPlanks();
  step(stage, 0, {}, 400);
  assert.equal(stage.plank.state, 'unstable');
  assert.equal(stage.plank.solids.length, 1);
});

test('a fall below the crossing still causes quicksand damage and preserves unconsumed planks', () => {
  const stage = create();
  craftPlanks(stage, 0);
  Object.assign(stage.players[1], { x: 480, y: 540, grounded: false });
  step(stage, 1, {}, 180);
  assert.equal(stage.health[1].value, 3);
  assert.equal(stage.plank.state, 'placed');
});

test('respawn after consumption stays on the safe bank; reset restores the one-time puzzle', () => {
  const stage = create();
  stand(stage.players[1], 350, LAND.low);
  craftPlanks(stage, 0);
  cross(stage, 1);
  step(stage, 0, {}, 600);
  assert.equal(stage.plank.state, 'consumed');
  stage.respawn(stage.players[1]);
  assert.ok(stage.players[1].x >= LAND.lower.x);
  assert.equal(stage.plank.state, 'consumed');
  stage.reset();
  assert.equal(stage.plank.state, 'materials');
  assert.equal(stage.plank.safeCheckpoint, false);
});

test('respawn during an automatic carry resumes placement without leaving a stuck sequence', () => {
  const stage = create();
  stand(stage.players[0], 650, LAND.lower);
  stage.crafting.open(stage.players[0]);
  step(stage, 0, {}, 210);
  solveCraft(stage.crafting);
  for (let i = 0; i < 250 && !stage.plank.auto; i++) step(stage);
  assert.ok(stage.plank.auto);
  stage.respawn(stage.players[0]);
  step(stage, 0, {}, 700);
  assert.equal(stage.plank.state, 'placed');
  assert.equal(stage.plank.auto, null);
  assert.equal(stage.health[0].value, 3);
});
