import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage3 } from '../src/stages/stage03/stage03.js';
import { StageManager } from '../src/core/stageManager.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import {
  ENTRANCE as E,
  WORLD,
  PYRAMID,
  STAIRS,
  FLOORS,
  leftWall,
  rightWall,
  resolvePyramidWalls,
  foundationSolids,
} from '../src/stages/stage03/foundationLayout.js';
import { EgyptPuzzlePanel } from '../src/stages/stage03/egyptPuzzlePanel.js';
import { getStageBriefing } from '../src/ui/stageBriefings.js';
import { egyptIntroView } from '../src/ui/screens/egyptIntroScreen.js';
import { stand, tick, held, DT } from '../test-support/stage3Pilot.js';
const make = () => new Stage3(CHARACTERS.slice(0, 2));

test('Stage 03 retains selected characters, shared diamonds, crew intro and existing skills page', () => {
  const m = new StageManager(),
    two = m.load(2, CHARACTERS.slice(2, 4));
  two.session.gems.blue = true;
  two.session.gems.green = true;
  const s = m.load(3, CHARACTERS.slice(2, 4));
  assert.equal(s.session, two.session);
  assert.equal(s.players[0].character, CHARACTERS[2]);
  assert.deepEqual(
    getStageBriefing(3).players.map((p) => p.role),
    ['Ancient Knowledge', 'Mechanical Strength'],
  );
  assert.match(egyptIntroView(), /sheet jungle-intro egypt-intro/);
  assert.match(egyptIntroView(), /start-stage-3/);
});
test('foundation instantiates no regular puzzle, secret, collectible, weapon, trap or exit', () => {
  const s = make();
  for (const key of ['solar', 'counterweight', 'secret', 'staff', 'floors', 'chamber'])
    assert.equal(s[key], undefined);
  tick(s, 8);
  assert.deepEqual(s.taskTimes, {});
  assert.equal(s.secretAt, undefined);
  assert.equal(s.weaponOwner, null);
  assert.equal(s.complete, false);
  assert.equal(s.destination, null);
  assert.equal(s.session.gems.gold, false);
});
test('each entrance control alone fails, simultaneous held controls raise a physical gate gradually', () => {
  const s = make();
  stand(s, 0, E.lever.x, WORLD.ground);
  stand(s, 1, E.wheel.x, WORLD.ground);
  tick(s, 4, () => [held(), {}]);
  assert.equal(s.entrance.progress, 0);
  tick(s, 4, () => [{}, held()]);
  assert.equal(s.entrance.progress, 0);
  tick(s, 1, () => [held(), held()]);
  assert.ok(s.entrance.progress > 0 && s.entrance.progress < 0.5);
  assert.equal(s.entrance.done, false);
  const partial = s.entrance.progress;
  tick(s, 0.5);
  assert.equal(s.entrance.progress, partial, 'ratchet holds the load when released');
  tick(s, 3, () => [held(), held()]);
  assert.equal(s.entrance.done, true);
  assert.ok(s.entrance.openedAt > 0);
  assert.deepEqual(s.taskTimes, {}, 'introduction is not Task 1');
  assert.equal(foundationSolids(s.entrance).at(-1).y, E.gate.y - E.gate.h - 18);
});
test('wrong location, swapped roles or a respawning helper cannot operate the entrance', () => {
  const s = make();
  stand(s, 0, E.wheel.x, WORLD.ground);
  stand(s, 1, E.lever.x, WORLD.ground);
  tick(s, 2, () => [held(), held()]);
  assert.equal(s.entrance.progress, 0);
  stand(s, 0, E.lever.x, WORLD.ground);
  stand(s, 1, E.wheel.x, WORLD.ground);
  s.hurt(1);
  tick(s, 0.2, () => [held(), held()]);
  assert.equal(s.entrance.progress, 0);
});
test('closed stone blocks the entry, open entrance can be walked through without changing player height', () => {
  const s = make();
  stand(s, 0, E.gate.x - 45, WORLD.ground);
  tick(s, 1, () => [{ move: 1 }, {}]);
  assert.ok(s.players[0].x + s.players[0].w <= E.gate.x + 0.001);
  assert.equal(s.inside[0], false);
  s.entrance.progress = 1;
  s.entrance.done = true;
  tick(s, 0.6, () => [{ move: 1 }, {}]);
  assert.equal(s.inside[0], true);
  assert.equal(s.players[0].y + s.players[0].h, WORLD.ground);
  assert.equal(s.scene, 'exterior', 'the first player waits in the doorway for the partner');
});
test('pyramid outline narrows consistently and stairs use small walkable risers with matching top heights', () => {
  assert.equal(leftWall(WORLD.ground), PYRAMID.left);
  assert.equal(rightWall(WORLD.ground), PYRAMID.right);
  assert.equal(leftWall(PYRAMID.tip), PYRAMID.center);
  for (const stair of STAIRS) {
    assert.ok(stair.rise <= 8);
    assert.equal(stair.surfaceY(stair.x0), stair.bottom);
    assert.equal(stair.surfaceY(stair.x1), stair.y);
    assert.ok(stair.y < stair.bottom);
  }
  assert.ok(leftWall(1500) > leftWall(2300));
  assert.ok(rightWall(1500) < rightWall(2300));
});
test('sloping wall collision corrects horizontal movement without teleporting between floors', () => {
  const p = { x: 1000, y: 1700, w: 28, h: 56, vx: -240 };
  const y = p.y;
  resolvePyramidWalls(p);
  assert.equal(p.x, leftWall(y) + PYRAMID.wall);
  assert.equal(p.y, y);
  assert.equal(p.vx, 0);
  p.x = 2500;
  p.vx = 240;
  resolvePyramidWalls(p);
  assert.equal(p.x + p.w, rightWall(y) - PYRAMID.wall);
  assert.equal(p.vx, 0);
});
test('a fall from a stairwell is physical and reaches a lower floor without health loss or checkpoint warp', () => {
  const s = make();
  s.devSkip('middle');
  stand(s, 0, 1260, 2080);
  s.inside[0] = true;
  const start = s.players[0].y;
  s.update(DT, [{}, {}]);
  assert.ok(s.players[0].y > start);
  assert.ok(s.players[0].y - start < 1);
  tick(s, 1);
  assert.ok(s.players[0].y + s.players[0].h > 2080);
  assert.equal(s.health[0].value, 4);
  assert.equal(s.respawns[0], null);
});
test('camera follows up and down at fixed character size; distant falls get an edge indicator', () => {
  const s = make(),
    outsideY = s.camera.y;
  s.devSkip('upper');
  assert.ok(s.camera.y < outsideY);
  assert.equal(s.camera.scale, 1);
  for (const p of s.players) {
    const q = s.camera.point(p);
    assert.equal(q.h, p.h);
    assert.ok(q.x >= 0 && q.x + q.w <= 1200);
    assert.ok(q.y >= 0 && q.y + q.h <= 660);
  }
  const highY = s.camera.y;
  stand(s, 0, 900, WORLD.ground);
  s.camera.update(1, s.players);
  assert.equal(s.camera.scale, 1);
  assert.ok(s.camera.edgeHints(s.players).some((h) => h.id === 1));
  stand(s, 1, 945, WORLD.ground);
  for (let i = 0; i < 120; i++) s.camera.update(DT, s.players);
  assert.ok(s.camera.y > highY);
  assert.equal(s.camera.edgeHints(s.players).length, 0);
  const c = s.camera,
    b = c.bounds;
  assert.ok(c.x - 600 >= 0);
  assert.ok(c.x + 600 <= b.width);
  assert.ok(c.y - 330 >= b.top);
  assert.ok(c.y + 330 <= b.bottom);
});

test('local damage costs one heart, grants immunity and exhaustion preserves session and characters', () => {
  const s = make();
  s.session.gems.blue = true;
  s.session.gems.green = true;
  s.session.gems.gold = true;
  s.hurt(0);
  assert.equal(s.health[0].value, 3);
  s.hurt(0);
  assert.equal(s.health[0].value, 3);
  assert.ok(s.respawns[0].active);
  tick(s, 2.1);
  s.health[0].value = 1;
  s.hurt(0);
  assert.ok(s.opening.active);
  assert.deepEqual(s.session.gems, { blue: true, green: true, gold: true });
  assert.equal(s.players[0].character, CHARACTERS[0]);
  assert.equal(s.entrance.progress, 0);
  assert.equal(s.panel, null);
  assert.equal(s.inside[0], false);
});
test('future task banner and diamond reward hooks remain available but are never called by the foundation', () => {
  const s = make();
  s.taskCompleted(1);
  assert.equal(s.taskTimes[1], 0);
  s.collectDiamond({ x: 900, y: 2500 });
  assert.equal(s.session.gems.gold, true);
  assert.ok(s.gemFlight);
  tick(s, 2);
  assert.equal(s.gemFlight, null);
});
test('reusable Egyptian puzzle panels still accept decoded, separately rotated placements in all modes', () => {
  for (const mode of ['mechanism', 'altar', 'diamonds']) {
    let solved = 0;
    const q = new EgyptPuzzlePanel(mode, () => solved++),
      fixture = { time: 0, solar: {} };
    for (let i = 0; i < 3; i++) {
      if (i) {
        q.update(DT, fixture, [{ move: 1 }, {}]);
        q.update(DT, fixture, [{}, {}]);
      }
      q.update(DT, fixture, [{ interact: true }, {}]);
      const p = q.parts[i],
        slot = q.slots.find((t) => t.kind === i);
      q.pointerDown(p);
      q.update(DT, fixture, [{}, {}]);
      for (let j = 0; j < slot.angle; j++)
        q.update(DT, fixture, [{}, { crafting: { cancel: true } }]);
      q.pointerDown(slot);
      q.update(DT, fixture, [{}, {}]);
      assert.equal(p.placed, true);
    }
    assert.equal(solved, 1);
    assert.equal(q.solved, true);
  }
  assert.ok(FLOORS.length > 5);
});

test('Egyptian stone grants each configured power once with the shared beam timing and releases controls', () => {
  const s = make();
  stand(s, 0, 320, WORLD.ground);
  stand(s, 1, 385, WORLD.ground);
  s.update(DT, [{}, {}]);
  assert.equal(s.energy.state, 'channel');
  assert.equal(s.powers.granted, false);
  const x = s.players[0].x;
  tick(s, 1.5, () => [{ move: 1 }, {}]);
  assert.equal(s.players[0].x, x);
  assert.equal(s.powers.granted, false);
  tick(s, 0.6);
  assert.equal(s.powers.granted, true);
  assert.equal(s.players[0].egyptPower, 'ancient-knowledge');
  assert.equal(s.players[1].egyptPower, 'mechanical-strength');
  assert.equal(s.players[0].abilities.jumpSpeed, 500);
  tick(s, 3);
  assert.equal(s.energy.state, 'done');
  s.update(DT, [{ move: 1 }, {}]);
  assert.ok(s.players[0].x > x);
  const power = s.players[0].egyptPower;
  s.hurt(0);
  tick(s, 2.1);
  assert.equal(s.energy.state, 'done');
  assert.equal(s.players[0].egyptPower, power);
});
test('stone fallback prevents missed abilities and power descriptors survive a reset without changing characters', () => {
  const defs = [
    { id: 'future-knowledge', role: 'Reader', symbol: 'eye', color: '#5fdcff', receptionLine: 'A' },
    {
      id: 'future-strength',
      role: 'Carrier',
      symbol: 'ankh',
      color: '#ffb347',
      receptionLine: 'B',
    },
  ];
  const s = new Stage3(CHARACTERS.slice(0, 2), undefined, undefined, { powerDefinitions: defs });
  tick(s, 5.1);
  assert.equal(s.powers.granted, true);
  assert.equal(s.players[0].egyptPower, defs[0].id);
  s.reset();
  assert.equal(s.powers.definitions, defs);
  assert.equal(s.powers.granted, false);
  assert.equal(s.players[0].character, CHARACTERS[0]);
});

test('both players walk into the door before the dark reveal; scene change never replaces positions', () => {
  const s = make();
  s.powers.granted = true;
  s.energy.state = 'done';
  s.entrance.progress = 1;
  s.entrance.done = true;
  stand(s, 0, 865, WORLD.ground);
  stand(s, 1, 700, WORLD.ground);
  s.update(DT, [{ move: 1 }, {}]);
  assert.equal(s.inside[0], true);
  assert.equal(s.doorTransition, null);
  tick(s, 0.2, () => [{ move: 1 }, {}]);
  const x = s.players[0].x;
  tick(s, 0.2, () => [{ move: 1 }, {}]);
  assert.equal(s.players[0].x, x);
  stand(s, 1, 865, WORLD.ground);
  tick(s, 0.15);
  assert.equal(s.doorTransition.phase, 'darken');
  assert.equal(s.scene, 'exterior');
  const positions = s.players.map((p) => [p.x, p.y]);
  assert.ok(
    Math.abs(positions[0][0] - positions[1][0]) >= 36,
    'separate waiting places keep both selected characters visible',
  );
  tick(s, 0.4, () => [
    { move: 1, jump: true },
    { move: -1, jump: true },
  ]);
  assert.equal(s.scene, 'interior');
  assert.equal(s.camera.scene, 'interior');
  assert.deepEqual(
    s.players.map((p) => [p.x, p.y]),
    positions,
  );
  assert.equal(s.camera.scale, 1);
  tick(s, 0.7);
  assert.equal(s.doorTransition.phase, 'reveal');
  assert.deepEqual(
    s.players.map((p) => [p.x, p.y]),
    positions,
  );
  tick(s, 0.7);
  assert.equal(s.doorTransition, null);
  assert.ok(s.players.every((p) => p.y + p.h === WORLD.ground));
  assert.deepEqual(s.taskTimes, {});
});
test('returning through the doorway transitions back to the Sahara without losing powers or progress', () => {
  const s = make();
  s.devSkip('lower');
  s.session.gems.blue = true;
  tick(s, 4, () => [{ move: -1 }, { move: -1 }]);
  assert.equal(s.scene, 'exterior');
  assert.equal(s.doorTransition, null);
  assert.equal(s.powers.granted, true);
  assert.equal(s.session.gems.blue, true);
  assert.equal(s.camera.scale, 1);
});
test('a leading player waits on the stairs instead of forcing the game to shrink', () => {
  const s = make();
  s.startAutoplay();
  s.opening.update(10);
  for (let i = 0; i < 120 * 20; i++) {
    s.update(DT, []);
    if (s.scene === 'interior' && !s.doorTransition) break;
  }
  s.stopAutoplay();
  tick(s, 12, () => [{ move: 1 }, {}]);
  assert.equal(s.camera.scale, 1);
  assert.ok(s.players[1].y - s.players[0].y < 420);
  assert.equal(s.camera.edgeHints(s.players).length, 0);
  const leading = s.players[0].y;
  tick(s, 4, () => [{}, { move: 1 }]);
  tick(s, 3, () => [{ move: 1 }, { move: 1 }]);
  assert.ok(s.players[0].y < leading);
  assert.equal(s.camera.scale, 1);
});
