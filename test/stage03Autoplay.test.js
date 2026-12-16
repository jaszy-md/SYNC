import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage3 } from '../src/stages/stage03/stage03.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { LEVELS, TOUR, WORLD } from '../src/stages/stage03/foundationLayout.js';
import { pauseView } from '../src/ui/screens/pauseScreen.js';
const DT = 1 / 120;
for (const previousGems of [false, true])
  test(`foundation tour jumps both characters from Sahara to top with preserved diamonds (${previousGems})`, () => {
    const s = new Stage3(CHARACTERS.slice(2, 4)),
      session = s.session;
    session.gems = { blue: previousGems, green: previousGems, gold: previousGems };
    s.startAutoplay();
    s.opening.update(10);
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
        const inputs = s.players.map((p, id) => ({
          move:
            Math.abs(p.x - (goal.x + id * (goal.offset ?? 30))) > 2
              ? Math.sign(goal.x + id * (goal.offset ?? 30) - p.x)
              : 0,
        }));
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
test('stopping autoplay gives movement back without resetting the foundation', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.startAutoplay();
  s.opening.update(10);
  for (let i = 0; i < 120 * 5; i++) s.update(DT, []);
  const x = s.players[0].x,
    t = s.time;
  s.stopAutoplay();
  s.update(DT, [{ move: -1 }, {}]);
  assert.equal(s.autoplay, null);
  assert.ok(s.players[0].x < x);
  assert.ok(s.time > t);
});
test('pause menu retains the autoplay entry for every stage', () => {
  for (const id of [1, 2, 3]) {
    assert.doesNotMatch(pauseView(id), /Helperverbinding/);
    assert.match(pauseView(id), /id="autoplay"/);
    assert.match(pauseView(id, true), /Autoplay stoppen/);
  }
});
