import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage3 } from '../src/stages/stage03/stage03.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { WORLD, PLATFORMS } from '../src/stages/stage03/foundationLayout.js';
test('the playable stage has no temporary beams or invisible beam collisions', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.devSkip('middle');
  assert.deepEqual(s.platforms, []);
  assert.ok(!s.solids.some((r) => r.id?.startsWith('beam-')));
  assert.ok(
    s.players.every((p) => p.y + p.h === WORLD.ground),
    'empty developer areas start safely on the floor',
  );
  const p = s.players[0];
  Object.assign(p, { x: PLATFORMS[0].x + 20, y: 2500 - p.h, grounded: false });
  for (let i = 0; i < 120; i++) s.update(1 / 120, [{}, {}]);
  assert.equal(p.y + p.h, WORLD.ground, 'the removed beam cannot catch a falling player');
  s.reset();
  assert.deepEqual(s.platforms, []);
});
test('the empty layout retains powers, co-op entrance, session and autoplay without claiming a completed level', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.session.gems.green = true;
  s.startAutoplay();
  for (let i = 0; i < 120 * 120 && s.autoplay.active; i++) s.update(1 / 120, []);
  assert.equal(s.autoplay.active, false);
  assert.equal(s.scene, 'interior');
  assert.equal(s.powers.granted, true);
  assert.equal(s.entrance.done, true);
  // Autoplay continues past the scales to the top, and without all diamonds falls back down.
  assert.equal(s.tomb.area, 'terrace');
  assert.equal(s.session.gems.green, true);
  assert.equal(s.complete, false);
  assert.ok(Number.isFinite(s.taskTimes[2]));
  assert.equal(s.scales.done, true);
  assert.doesNotMatch(s.getHintMessage(), /Spring via/);
});

test('new layer platforms are used consistently by autoplay and survive reset', () => {
  const platforms = [
    { x: 1000, y: 2534, w: 140, h: 10 },
    { x: 1170, y: 2468, w: 140, h: 10 },
  ];
  const s = new Stage3(CHARACTERS.slice(0, 2), undefined, undefined, { platforms });
  s.devSkip('lower');
  s.startAutoplay();
  for (let i = 0; i < 120 * 40 && s.autoplay.active; i++) s.update(1 / 120, []);
  assert.equal(s.autoplay.active, false);
  assert.deepEqual(s.autoplay.indices, [2, 2]);
  assert.ok(s.players.every((p) => p.y + p.h === 2468));
  s.reset();
  assert.deepEqual(s.platforms, platforms);
});
