import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage3WithTestBeams as Stage3 } from '../test-support/stage3WithTestBeams.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import {
  LEVELS,
  TOUR,
  WORLD,
  leftWall,
  rightWall,
} from '../src/stages/stage03/foundationLayout.js';
import { pauseView } from '../src/ui/screens/pauseScreen.js';
const DT = 1 / 120;
for (const previousGems of [false, true])
  test(`foundation tour jumps both characters from Sahara to top with preserved diamonds (${previousGems})`, () => {
    const s = new Stage3(CHARACTERS.slice(2, 4)),
      session = s.session;
    session.gems = { blue: previousGems, green: previousGems, gold: previousGems };
    s.startAutoplay();
    s.opening?.update(10);
    const visited = [new Set(), new Set()];
    const beams = [new Set(), new Set()];
    let y = s.camera.y;
    s.enterRoom = () => {
      throw new Error('Normal traversal must not teleport');
    };
    for (let i = 0; i < 120 * 90 && s.autoplay.active; i++) {
      const before = s.players.map((p) => p.y);
      s.update(DT, []);
      s.players.forEach((p, id) => {
        assert.ok(
          Math.abs(p.y - before[id]) <= 9,
          'ordinary physics never teleports between floors',
        );
        if (p.grounded)
          TOUR.forEach((beam, i) => {
            if (Math.abs(p.y + p.h - beam.y) < 1) beams[id].add(i);
          });
        if (p.grounded)
          LEVELS.forEach((fy, j) => {
            if (Math.abs(p.y + p.h - fy) < 1) visited[id].add(j);
          });
      });
    }
    assert.equal(s.autoplay.active, false);
    assert.equal(s.entrance.done, true);
    assert.ok(s.inside.every(Boolean));
    assert.ok(s.camera.y < y);
    for (const floors of visited) assert.equal(floors.size, LEVELS.length);
    for (const landed of beams) assert.equal(landed.size, TOUR.length);
    assert.equal(s.session, session);
    assert.deepEqual(session.gems, { blue: previousGems, green: previousGems, gold: previousGems });
    assert.deepEqual(s.taskTimes, {});
    assert.equal(s.complete, false);
    assert.equal(s.destination, null);
    assert.ok(s.health.every((h) => h.value === 4));
    assert.equal(s.players[0].character, CHARACTERS[2]);
    // Descend through the same solid beams with normal directional input.
    for (const goal of [...TOUR].reverse().concat([{ x: 920, y: WORLD.ground }])) {
      let done = false;
      for (let frame = 0; frame < 120 * 12; frame++) {
        const inputs = s.players.map((p, id) => {
          let target = goal.x + id * (goal.offset ?? 30);
          // Overlapping beams require walking fully off the support before steering
          // toward the lower beam, just as a player would do manually.
          const support =
            p.grounded &&
            p.y + p.h < goal.y - 1 &&
            TOUR.find((b) => Math.abs(p.y + p.h - b.y) < 1 && p.x < b.x + b.w && p.x + p.w > b.x);
          if (support && target + p.w > support.x && target < support.x + support.w) {
            const exits = [support.x - p.w - 3, support.x + support.w + 3].filter(
              (x) => x >= leftWall(p.y) + 8 && x + p.w <= rightWall(p.y) - 8,
            );
            exits.sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
            target = exits[0] ?? target;
          }
          return { move: Math.abs(p.x - target) > 2 ? Math.sign(target - p.x) : 0 };
        });
        s.update(DT, inputs);
        done = s.players.every(
          (p, id) =>
            Math.abs(p.x - goal.x - id * (goal.offset ?? 30)) < 3 &&
            p.grounded &&
            Math.abs(p.y + p.h - goal.y) < 3,
        );
        if (done) break;
      }
      assert.ok(done, `descending reaches ${goal.x}, ${goal.y}`);
    }
    assert.ok(s.players.every((p) => p.y + p.h === 2600));
    assert.ok(s.health.every((h) => h.value === 4));
  });
test('stopping autoplay preserves the run and waits for unfinished power dialogue before releasing movement', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.startAutoplay();
  s.opening?.update(10);
  for (let i = 0; i < 120 * 5; i++) s.update(DT, []);
  const t = s.time,
    x = s.players[0].x;
  s.stopAutoplay();
  s.update(DT, [{ move: -1 }, {}]);
  assert.equal(s.autoplay, null);
  assert.equal(s.energy.locked, true);
  assert.equal(s.players[0].x, x);
  while (s.energy.locked) s.update(DT, [{}, {}]);
  const after = s.players[0].x;
  s.update(DT, [{ move: -1 }, {}]);
  assert.ok(s.players[0].x < after);
  assert.ok(s.time > t);
});

test('pause menu retains the autoplay entry for every stage', () => {
  for (const id of [1, 2, 3]) {
    assert.doesNotMatch(pauseView(id), /Helperverbinding/);
    assert.match(pauseView(id), /id="autoplay"/);
    assert.match(pauseView(id, true), /Autoplay stoppen/);
  }
});

test('starting autoplay midway preserves the exact run and finishes from the current beams', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.devSkip('middle');
  s.health[0].value = 2;
  s.time = 40;
  s.session.gems.green = true;
  const before = {
    players: s.players,
    positions: s.players.map((p) => [p.x, p.y]),
    camera: s.camera,
    energy: s.energy,
    entrance: s.entrance,
    session: s.session,
    health: s.health,
  };
  s.startAutoplay();
  assert.equal(s.players, before.players);
  assert.equal(s.camera, before.camera);
  assert.equal(s.energy, before.energy);
  assert.equal(s.entrance, before.entrance);
  assert.equal(s.health, before.health);
  assert.equal(s.time, 40);
  assert.equal(s.session, before.session);
  assert.deepEqual(
    s.players.map((p) => [p.x, p.y]),
    before.positions,
  );
  assert.deepEqual(s.autoplay.indices, [20, 20]);
  for (let i = 0; i < 120 * 90 && s.autoplay.active; i++) s.update(DT, []);
  assert.equal(s.autoplay.active, false);
  assert.equal(s.health[0].value, 2);
  assert.equal(s.session.gems.green, true);
  assert.ok(s.players.every((p) => Math.abs(p.y + p.h - LEVELS.at(-1)) < 1));
});
test('autoplay resumes safely from mid-jump and after a manual stop without restarting the run', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.devSkip('middle');
  s.update(DT, [{ jump: true }, { jump: true }]);
  const before = s.players.map((p) => [p.x, p.y, p.vy]);
  s.startAutoplay();
  assert.deepEqual(
    s.players.map((p) => [p.x, p.y, p.vy]),
    before,
  );
  for (let i = 0; i < 120 * 2; i++) s.update(DT, []);
  s.stopAutoplay();
  const positions = s.players.map((p) => [p.x, p.y]);
  s.startAutoplay();
  assert.deepEqual(
    s.players.map((p) => [p.x, p.y]),
    positions,
  );
  for (let i = 0; i < 120 * 90 && s.autoplay.active; i++) s.update(DT, []);
  assert.equal(s.autoplay.active, false);
});

test('autoplay preserves an already partly opened entrance and received powers', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.energy.state = 'done';
  s.energy.grant(s);
  s.entrance.progress = 0.6;
  s.time = 50;
  const progress = s.entrance.progress,
    energy = s.energy,
    players = s.players;
  s.startAutoplay();
  assert.equal(s.entrance.progress, progress);
  assert.equal(s.energy, energy);
  assert.equal(s.powers.granted, true);
  assert.equal(s.players, players);
  assert.equal(s.time, 50);
  for (let i = 0; i < 120 * 90 && s.autoplay.active; i++) s.update(DT, []);
  assert.equal(s.autoplay.active, false);
});

test('resumed autoplay recovers its route after an existing co-op return', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.devSkip('upper');
  Object.assign(s.players[1], { x: 920, y: WORLD.ground - s.players[1].h, grounded: true });
  s.startAutoplay();
  assert.deepEqual(s.autoplay.indices, [40, 0]);
  let returned = false;
  for (let i = 0; i < 120 * 100 && s.autoplay.active; i++) {
    s.update(DT, []);
    returned ||= !!s.tether.pull;
  }
  assert.equal(returned, true);
  assert.equal(s.autoplay.active, false);
  assert.deepEqual(s.autoplay.indices, [40, 40]);
});
