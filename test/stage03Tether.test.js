import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage3WithTestBeams as Stage3 } from '../test-support/stage3WithTestBeams.js';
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
  test(
    'preserves horizontal view and only follows downward during countdown and pull: ' + focus,
    () => {
      const s = separated(focus);
      let held = null,
        starts = 0,
        wasPulling = false,
        completed = false;
      for (let i = 0; i < 120 * 8; i++) {
        const before = s.camera.y;
        s.update(1 / 120, [{}, {}]);
        if (s.tether.view) {
          held ??= { ...s.tether.view };
          assert.equal(s.tether.view.x, held.x);
          assert.ok(s.camera.y >= before - 1e-8, 'held view never turns upward');
          assert.equal(s.camera.x, held.x);
          assert.equal(s.camera.y, s.tether.view.y);
        }
        if (s.tether.pull && !wasPulling) starts++;
        if (wasPulling && !s.tether.pull) completed = true;
        if (completed)
          assert.ok(
            Math.abs(s.camera.y - before) < 10.1,
            'normal following resumes without a jump',
          );
        wasPulling = !!s.tether.pull;
      }
      assert.equal(starts, 1);
      assert.equal(completed, true);
      assert.equal(s.tether.view, null);
      assert.equal(s.players[0].y + s.players[0].h, WORLD.ground);
      assert.equal(s.players[1].y + s.players[1].h, WORLD.ground);
      assert.ok(s.camera.point(s.players[0]).y < 660);
    },
  );

test('a landing laggard stays fully visible even when the countdown began with only their head showing', () => {
  const s = separated('behind');
  s.camera.y = 2250;
  s.tether.view = { x: s.camera.x, y: 2250 };
  s.tether.elapsed = 2.8;
  assert.ok(s.camera.point(s.players[1]).y + s.players[1].h > 660);
  let previous = s.camera.y;
  for (let i = 0; i < 120; i++) {
    s.update(1 / 120, [{}, {}]);
    assert.ok(s.camera.y >= previous - 1e-8);
    assert.ok(s.camera.y - previous < 2200 / 120 + 0.1);
    previous = s.camera.y;
  }
  const p = s.camera.point(s.players[1]);
  assert.ok(p.y >= 0 && p.y + p.h <= 620, 'full character and at least 40 pixels of landing room');
  assert.equal(s.camera.x, 1320);
  assert.ok(s.tether.pull);
});

test('falling toward the bottom floor during countdown keeps the whole character in view', () => {
  const s = separated();
  stand(s.players[1], 920, 2300);
  s.players[1].grounded = false;
  s.camera.y = 2015;
  let largestBottom = 0,
    previous = s.camera.y;
  for (let i = 0; i < 240; i++) {
    s.update(1 / 120, [{}, {}]);
    const p = s.camera.point(s.players[1]);
    largestBottom = Math.max(largestBottom, p.y + p.h);
    assert.ok(s.camera.y >= previous - 1e-8);
    previous = s.camera.y;
  }
  assert.ok(largestBottom <= 660, 'falling body never drops below the view');
  assert.equal(s.players[1].y + s.players[1].h, WORLD.ground);
  const p = s.camera.point(s.players[1]);
  assert.ok(p.y + p.h <= 620, 'landing leaves room beneath the feet');
});

test('after one player drops, the other jumping at the screen edge cannot restart the countdown or shake the camera', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.devSkip('lower');
  stand(s.players[0], 920, WORLD.ground);
  const beam = PLATFORMS[7];
  stand(s.players[1], beam.x + 40, beam.y);
  s.camera.focus = 0;
  s.camera.setScene('interior', [s.players[0], s.players[0]]);
  let separation = false,
    wasPulling = false,
    returns = 0,
    last = s.camera.y;
  for (let i = 0; i < 120 * 9; i++) {
    s.update(1 / 120, [{}, { jump: i === 0 }]);
    separation ||= !!s.tether.view;
    if (separation)
      assert.ok(
        s.camera.y >= last - 1e-6,
        'camera cannot turn back upward after separation starts',
      );
    if (s.tether.pull && !wasPulling) {
      returns++;
      assert.equal(s.tether.pull.id, 1, 'upper player returns to lower player');
    }
    wasPulling = !!s.tether.pull;
    last = s.camera.y;
  }
  assert.equal(separation, true);
  assert.equal(returns, 1);
  assert.equal(s.players[1].y + s.players[1].h, WORLD.ground);
});

test('real falling inputs followed by the other player jumping up cause one return without upward camera shake', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.devSkip('lower');
  const beam = PLATFORMS[7];
  stand(s.players[0], beam.x + 30, beam.y);
  stand(s.players[1], beam.x + 80, beam.y);
  s.camera.setScene('interior', s.players);
  for (let i = 0; i < 240; i++) s.update(1 / 120, [{ move: s.players[0].x > 850 ? -1 : 0 }, {}]);
  assert.equal(s.players[0].y + s.players[0].h, WORLD.ground);
  assert.equal(s.players[1].y + s.players[1].h, beam.y);
  let started = false,
    previous = s.camera.y,
    pulls = 0,
    wasPulling = false;
  for (let i = 0; i < 1080; i++) {
    s.update(1 / 120, [
      {},
      { jump: i === 0, move: i < 120 && s.players[1].x < PLATFORMS[8].x + 30 ? 1 : 0 },
    ]);
    started ||= !!s.tether.view;
    if (started && s.tether.view)
      assert.ok(s.camera.y >= previous - 1e-6, 'held view never reverses after a jump');
    if (s.tether.pull && !wasPulling) {
      pulls++;
      assert.equal(s.tether.pull.id, 1);
    }
    wasPulling = !!s.tether.pull;
    previous = s.camera.y;
  }
  assert.equal(pulls, 1);
  assert.equal(s.players[1].y + s.players[1].h, WORLD.ground);
});

test('countdown allows free movement and gently pans before a visibly animated return', () => {
  const s = separated();
  const start = { x: s.players[0].x, y: s.players[0].y, camera: s.camera.y };
  let largestStep = 0;
  for (let i = 0; i < 348; i++) {
    const before = s.camera.y;
    s.update(1 / 120, [{ move: i < 24 ? 1 : 0, jump: i === 0 }, {}]);
    largestStep = Math.max(largestStep, s.camera.y - before);
    assert.equal(s.tether.pull, null, 'no forced return before the three seconds');
    if (i === 29) {
      assert.ok(
        s.players[0].x > start.x + 20 && s.players[0].y < start.y - 20,
        'normal move and jump still work',
      );
      assert.ok(s.camera.y - start.camera < 65, 'camera does not drop a floor at countdown start');
    }
  }
  assert.ok(largestStep <= 600 / 120 + 0.1, 'stationary laggard is approached with a gentle pan');
  let visible = 0,
    sawPull = false;
  for (let i = 0; i < 600; i++) {
    s.update(1 / 120, [{}, {}]);
    if (s.tether.pull) {
      sawPull = true;
      const q = s.camera.point(s.players[0]);
      if (q.y >= 0 && q.y + q.h <= 660) visible += 1 / 120;
    } else if (sawPull) break;
  }
  assert.ok(
    sawPull && visible >= 0.5,
    'returning character is visibly animated for at least half a second',
  );
  assert.equal(s.players[0].y + s.players[0].h, WORLD.ground);
});
