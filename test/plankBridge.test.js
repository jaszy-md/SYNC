import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage2 } from '../src/stages/stage02/stage02.js';
import { LAND, QUICKSAND } from '../src/stages/stage02/stage02Layout.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { idle } from '../test-support/stage.js';
import { craftBridge } from '../test-support/crafting.js';

const DT = 1 / 120;
const create = () => new Stage2(CHARACTERS.slice(0, 2));
function step(stage, id, action = {}, frames = 1) {
  for (let frame = 0; frame < frames; frame++)
    stage.update(
      DT,
      [0, 1].map((i) => (i === id ? { ...idle(), ...action } : idle())),
    );
}
function stand(player, x, surface) {
  Object.assign(player, { x, y: surface.y - player.h, vx: 0, vy: 0, grounded: true });
}
function deploy(stage, id, x = 610) {
  const helper = stage.players[id];
  if (stage.plank.state === 'materials') craftBridge(stage, id);
  else {
    stand(helper, 710, LAND.nearBank);
    step(stage, id, { interact: true });
  }
  stand(helper, 710, LAND.nearBank);
  assert.equal(stage.plank.carrier, id);
  // Walk down to the broad placement zone through the normal player physics.
  for (let i = 0; i < 100 && helper.x > x; i++) step(stage, id, { move: -1 });
  for (let i = 0; i < 60 && !helper.grounded; i++) step(stage, id);
  step(stage, id, { interact: true });
  assert.equal(stage.plank.state, 'falling');
  assert.equal(stage.plank.solids.length, 0);
  step(stage, id, {}, 90);
  assert.equal(stage.plank.state, 'placed');
}

for (const helperId of [0, 1]) {
  test(`player ${helperId + 1} places the bridge and the partner crosses safely with one thank-you`, () => {
    const stage = create();
    const helped = stage.players[1 - helperId];
    stand(helped, 350, LAND.low);
    deploy(stage, helperId);
    const { bridge, support } = stage.plank;
    assert.ok(bridge.x < QUICKSAND.x && bridge.x + bridge.w > LAND.lower.x);
    assert.equal(bridge.y + bridge.h, LAND.lower.y);
    assert.equal(support.y, bridge.y + bridge.h);
    assert.equal(support.y + support.h, LAND.low.y);
    assert.deepEqual(stage.plank.pose, { x: bridge.x, y: bridge.y, angle: 0 });
    step(stage, helped.id, { move: 1, jump: true });
    for (let i = 0; i < 135 && helped.x < 625; i++) step(stage, helped.id, { move: 1 });
    step(stage, helped.id, {}, 15);
    assert.ok(helped.x >= LAND.lower.x && helped.grounded);
    assert.deepEqual(
      stage.health.map(({ value }) => value),
      [4, 4],
    );
    assert.deepEqual(stage.sinking, [null, null]);
    assert.equal(stage.plank.speech.index, helped.id);
    assert.ok(stage.plank.speech.until > stage.time);
    const speech = stage.plank.speech;
    step(stage, helperId, { move: -1 }, 65);
    assert.ok(stage.players[helperId].grounded);
    assert.equal(stage.players[helperId].y + stage.players[helperId].h, bridge.y);
    step(stage, helperId, { move: 1 }, 65);
    step(stage, helped.id, { move: -1 }, 70);
    step(stage, helped.id, { move: 1 }, 70);
    assert.equal(stage.plank.speech, speech);
    assert.ok(speech.until < stage.time);
    assert.deepEqual(stage.plank.pose, { x: bridge.x, y: bridge.y, angle: 0 });
  });
}

test('pickup is exclusive, uses a fresh interaction, follows walking, and permits dropping and re-pickup', () => {
  const stage = create();
  const [a, b] = stage.players;
  craftBridge(stage, 0);
  stand(a, 710, LAND.nearBank);
  step(stage, 0, { interact: true });
  stand(b, 710, LAND.nearBank);
  stage.update(DT, [
    { ...idle(), interact: true },
    { ...idle(), interact: true },
  ]);
  assert.equal(stage.plank.carrier, 0);
  const x = stage.plank.pose.x;
  step(stage, 0, { move: 1, interactHeld: true }, 12);
  assert.ok(stage.plank.pose.x > x);
  assert.equal(stage.plank.carrier, 0);
  assert.ok(!a.hanging);
  step(stage, 0, { interact: true });
  assert.equal(stage.plank.state, 'resting');
  step(stage, 1, { interact: true });
  assert.equal(stage.plank.carrier, 1);
  stand(a, 390, LAND.low);
  assert.equal(stage.plank.canPickUp(a), false);
});

test('multiple edge positions deploy identically and restarting resets every puzzle state', () => {
  for (const x of [594, 630, 650]) {
    const stage = create();
    deploy(stage, 0, x);
    const old = stage.plank;
    old.thanked = true;
    old.speech = { index: 1, until: stage.time + 2 };
    stage.reset();
    assert.notEqual(stage.plank, old);
    assert.equal(stage.plank.state, 'materials');
    assert.equal(stage.plank.carrier, null);
    assert.equal(stage.plank.speech, null);
    assert.equal(stage.plank.thanked, false);
    assert.equal(stage.plank.crossed.size, 0);
    assert.equal(stage.solids.length, Object.keys(LAND).length);
  }
});

test('losing a carried plank recovers it and preserves quicksand damage and local respawn', () => {
  const stage = create();
  craftBridge(stage, 0);
  stand(stage.players[0], 710, LAND.nearBank);
  Object.assign(stage.players[0], { x: 470, y: QUICKSAND.y - stage.players[0].h, grounded: false });
  step(stage, 0);
  assert.ok(stage.sinking[0]);
  assert.equal(stage.plank.state, 'resting');
  assert.equal(stage.plank.carrier, null);
  step(stage, 0, {}, 180);
  assert.equal(stage.health[0].value, 3);
  assert.equal(stage.health[1].value, 4);
  assert.equal(stage.plank.speech, null);
});

test('a bridge does not protect a player who falls into the sand below its collision surface', () => {
  const stage = create();
  deploy(stage, 0);
  Object.assign(stage.players[1], { x: 480, y: 540, grounded: false });
  step(stage, 1, {}, 180);
  assert.equal(stage.health[1].value, 3);
  assert.equal(stage.plank.state, 'placed');
});

test('dropping in the air recovers the plank and a right-to-left excursion does not trigger thanks', () => {
  const stage = create();
  craftBridge(stage, 0);
  stand(stage.players[0], 710, LAND.nearBank);
  step(stage, 0, { jump: true });
  step(stage, 0, { interact: true });
  assert.equal(stage.plank.state, 'resting');
  deploy(stage, 1);
  stand(stage.players[0], 620, LAND.lower);
  step(stage, 0, { jump: true, move: -1 });
  step(stage, 0, { move: -1 }, 35);
  step(stage, 0, { move: 1 }, 60);
  assert.equal(stage.plank.speech, null);
});
