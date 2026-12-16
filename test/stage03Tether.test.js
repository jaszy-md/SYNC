import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage3 } from '../src/stages/stage03/stage03.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { PLATFORMS, WORLD } from '../src/stages/stage03/foundationLayout.js';
import { PyramidCamera } from '../src/stages/stage03/pyramidCamera.js';
const stand = (p, x, feet) => Object.assign(p, { x, y: feet - p.h, vx: 0, vy: 0, grounded: true });
function separated(focus = 'front') {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.devSkip('lower');
  stand(s.players[0], PLATFORMS[19].x + 30, PLATFORMS[19].y);
  stand(s.players[1], 920, WORLD.ground);
  const p = s.players[focus === 'front' ? 0 : 1];
  s.camera.setScene('interior', [p, p]);
  return s;
}
test('countdown starts only when the whole character leaves the shared screen', () => {
  const s = separated(),
    p = s.players[1];
  p.y = s.camera.y + 330 - 1;
  s.tether.update(0.5, s);
  assert.equal(s.tether.countdown, null);
  p.y += 2;
  s.tether.update(0.01, s);
  assert.equal(s.tether.countdown, 3);
  s.tether.update(1, s);
  assert.equal(s.tether.countdown, 2);
  s.tether.update(1, s);
  assert.equal(s.tether.countdown, 1);
  p.y = s.players[0].y;
  s.tether.update(0.1, s);
  assert.equal(s.tether.countdown, null);
});
for (const focus of ['front', 'behind'])
  test('pull always returns the leader to the laggard, camera focus: ' + focus, () => {
    const s = separated(focus),
      behind = { x: s.players[1].x, y: s.players[1].y };
    s.session.gems.blue = true;
    const original = s.players[0].y;
    s.tether.update(2.99, s);
    assert.equal(s.tether.pull, null);
    s.tether.update(0.02, s);
    assert.equal(s.tether.pull.id, 0);
    assert.equal(s.tether.pull.anchor, 1);
    s.tether.update(s.tether.pull.duration / 2, s);
    assert.ok(s.players[0].y > original && s.players[0].y < s.tether.pull.target.y);
    // The anchor can jump during the animation without moving its captured destination upward.
    stand(s.players[1], PLATFORMS[15].x, PLATFORMS[15].y);
    s.tether.update(s.tether.pull.duration / 2, s);
    assert.equal(s.players[0].y + s.players[0].h, WORLD.ground);
    assert.equal(s.players[0].grounded, true);
    assert.equal(s.tether.pull, null);
    assert.equal(s.players[0].y, behind.y);
    assert.equal(s.health[0].value, 4);
    assert.equal(s.session.gems.blue, true);
  });
test('a falling laggard must land before the leader is returned; respawn cancels the countdown', () => {
  const s = separated();
  s.players[1].grounded = false;
  s.tether.update(4, s);
  assert.equal(s.tether.pull, null);
  s.players[1].grounded = true;
  s.tether.update(0.01, s);
  assert.ok(s.tether.pull);
  s.respawns[0] = { active: true };
  s.tether.update(0.1, s);
  assert.equal(s.tether.pull, null);
  assert.equal(s.tether.elapsed, 0);
});
test('outside the pyramid, forward means further right and never rewards a distant player', () => {
  const s = separated();
  s.scene = 'exterior';
  stand(s.players[0], 1900, WORLD.ground);
  stand(s.players[1], 120, WORLD.ground);
  s.camera.setScene('exterior', [s.players[1], s.players[1]]);
  s.tether.update(3.1, s);
  assert.equal(s.tether.pull.id, 0);
  assert.ok(s.tether.pull.target.x < 200);
});
test('a reset clears both countdown and pull state', () => {
  const s = separated();
  s.tether.update(3.1, s);
  s.reset();
  assert.equal(s.tether.elapsed, 0);
  assert.equal(s.tether.pull, null);
});
test('fast falls are followed sooner while the camera remains smooth', () => {
  const ps = [0, 1].map((id) => ({
    id,
    x: 1100 + id * 40,
    y: 500,
    w: 28,
    h: 56,
    grounded: false,
    vy: 1700,
  }));
  const slow = new PyramidCamera(ps),
    fast = new PyramidCamera(ps);
  slow.setScene('interior', ps);
  fast.setScene('interior', ps);
  for (let i = 0; i < 120; i++) {
    ps.forEach((p) => (p.y += 1700 / 120));
    const before = fast.y;
    fast.update(1 / 120, ps);
    slow.update(
      1 / 120,
      ps.map((p) => ({ ...p, vy: 0 })),
    );
    assert.ok(Math.abs(fast.y - before) < 2200 / 120 + 0.1);
  }
  assert.ok(ps[0].y - fast.y < (ps[0].y - slow.y) * 0.65);
  assert.ok(fast.point(ps[0]).y < 660);
});

for (const focus of ['front', 'behind'])
  test('camera stays with the laggard instead of returning to the pulled player: ' + focus, () => {
    const s = separated(focus);
    let previous = s.camera.y,
      sawPull = false;
    for (let i = 0; i < 120 * 7; i++) {
      s.update(1 / 120, [{}, {}]);
      assert.ok(s.camera.y >= previous - 1e-7, 'camera never turns upward toward the leader');
      if (focus === 'behind') assert.equal(s.camera.y, 2330, 'camera remains at the laggard');
      previous = s.camera.y;
      sawPull ||= !!s.tether.pull;
    }
    assert.equal(sawPull, true);
    assert.equal(s.tether.pull, null);
    assert.equal(s.players[0].y + s.players[0].h, WORLD.ground);
    assert.equal(s.players[1].y + s.players[1].h, WORLD.ground);
  });
