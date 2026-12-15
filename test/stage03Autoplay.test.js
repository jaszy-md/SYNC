import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage3 } from '../src/stages/stage03/stage03.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { pauseView } from '../src/ui/screens/pauseScreen.js';

for (const previousGems of [false, true])
  test(`autoplay physically finishes all tasks and the ${previousGems ? 'alternate' : 'regular'} route`, () => {
    const stage = new Stage3(CHARACTERS.slice(2, 4));
    const session = stage.session;
    session.gems.blue = previousGems;
    session.gems.green = previousGems;
    stage.enterRoom('solar'); // Starting from a partial run returns to a known demo start.
    stage.startAutoplay();
    const rooms = new Set();
    for (let frame = 0; frame < 120 * 90 && !stage.complete; frame++) {
      if (stage.opening?.active) stage.opening.update(1 / 120);
      else stage.update(1 / 120, []);
      rooms.add(stage.room);
    }
    assert.equal(stage.complete, true, stage.autoplay?.label);
    assert.equal(stage.counterweight.done, true);
    assert.equal(stage.solar.done, true);
    assert.equal(stage.secret.discovered, true);
    assert.equal(stage.secret.done, true);
    assert.ok(Number.isFinite(stage.taskTimes[1]) && Number.isFinite(stage.taskTimes[2]));
    assert.ok(Number.isFinite(stage.secretAt));
    assert.equal(rooms.size, 5);
    assert.equal(stage.session, session);
    assert.deepEqual(session.gems, { blue: previousGems, green: previousGems, gold: true });
    assert.equal(stage.destination.level, previousGems ? 5 : 2);
    assert.ok(stage.health.every((h) => h.value === 4));
    assert.equal(stage.players[0].character, CHARACTERS[2]);
  });

test('stopping autoplay gives movement back without resetting the current run', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.startAutoplay();
  s.opening.update(10);
  for (let i = 0; i < 120; i++) s.update(1 / 120, []);
  const before = s.players[0].x,
    time = s.time;
  s.stopAutoplay();
  s.update(1 / 120, [{ move: -1 }, { move: 0 }]);
  assert.equal(s.autoplay, null);
  assert.ok(s.players[0].x < before);
  assert.ok(s.time > time);
});

test('pause menu exposes autoplay for every stage and keeps the existing helper in Stage 01 and 02', () => {
  assert.match(pauseView(3), /id="autoplay"/);
  assert.doesNotMatch(pauseView(3), /Helperverbinding/);
  assert.match(pauseView(3, true), /Autoplay stoppen/);
  for (const id of [1, 2]) {
    assert.match(pauseView(id), /Helperverbinding/);
    assert.match(pauseView(id), /id="autoplay"/);
    assert.match(pauseView(id, true), /Autoplay stoppen/);
  }
});
