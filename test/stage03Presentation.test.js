import { CROWN, outerHalfWidth, INTERIOR } from '../src/stages/stage03/foundationLayout.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { PyramidCamera } from '../src/stages/stage03/pyramidCamera.js';
import { Stage3 } from '../src/stages/stage03/stage03.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { surroundGeometry } from '../src/ui/egyptSurround.js';
const actors = (y) => [
  { id: 0, x: 1100, y, w: 28, h: 56 },
  { id: 1, x: 1140, y, w: 28, h: 56 },
];
function motion(fps) {
  const ps = actors(2400),
    c = new PyramidCamera(ps);
  c.setScene('interior', ps);
  const trace = [];
  for (let i = 0; i < fps * 10; i++) {
    const t = (i + 1) / fps,
      y = 2400 - 300 * Math.min(t, 4) + 300 * Math.max(0, Math.min(t - 5, 4));
    ps.forEach((p) => (p.y = y));
    const before = c.y;
    c.update(1 / fps, ps, [{ move: 1 }, {}]);
    assert.ok(Math.abs(c.y - before) <= 1200 / fps + 0.1, 'bounded camera displacement');
    assert.equal(c.scale, 1);
    if ((i + 1) % fps === 0) trace.push(c.y);
  }
  return trace;
}
test('upward and downward camera follow remain consistent at 30, 60 and 120 fps', () => {
  const baseline = motion(120);
  for (const fps of [30, 60]) {
    const sample = motion(fps);
    for (let i = 0; i < baseline.length; i++)
      assert.ok(
        Math.abs(sample[i] - baseline[i]) < 12,
        `frame-rate agreement at ${fps} fps / second ${i + 1}`,
      );
  }
  assert.ok(baseline[3] < baseline[0]);
  assert.ok(baseline[9] > baseline[5]);
});
test('separation threshold and focus changes never produce a camera position jump', () => {
  const ps = actors(1200),
    c = new PyramidCamera(ps);
  c.setScene('interior', ps);
  for (let i = 0; i < 500; i++) {
    ps[0].y = 1200 - i * 4;
    ps[1].y = 1200;
    const before = c.y;
    c.update(1 / 120, ps, [
      { move: 1, jump: i % 100 === 0 },
      { move: -1, jump: i % 100 === 50 },
    ]);
    assert.ok(Math.abs(c.y - before) <= 10.1);
  }
});
test('render interpolation keeps camera and both characters in the same frame without mutating physics', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.energy.state = 'done';
  s.update(1 / 120, [{ move: 1 }, {}]);
  const state = s.players.map((p) => ({ x: p.x, y: p.y })),
    camera = s.camera.y;
  s.setRenderFraction(0.5);
  const view = s.presentationFrame();
  assert.equal(view.players[0].x, (s.previousFrame.players[0].x + s.players[0].x) / 2);
  assert.equal(view.camera.y, (s.previousFrame.y + s.camera.y) / 2);
  assert.equal(view.players[0].w, s.players[0].w);
  assert.equal(view.players[0].character, s.players[0].character);
  assert.equal(typeof view.players[0].draw, 'function');
  assert.equal(s.camera.y, camera);
  assert.deepEqual(
    s.players.map((p) => ({ x: p.x, y: p.y })),
    state,
  );
});
test('surround and cutaway follow one straight triangle at every camera height', () => {
  const rect = { left: 200, top: 86, width: 1200, height: 660 };
  for (const cameraY of [2330, 1000, -100]) {
    const p = surroundGeometry(rect, 920, cameraY);
    assert.equal(p.tip.y, rect.top + 330 + CROWN.tip - cameraY);
    assert.equal(p.tip.x, 800);
    assert.equal(p.left.y, p.right.y);
    assert.ok(p.left.x < rect.left);
    assert.ok(p.right.x > rect.left + rect.width);
    const slope = (p.right.x - p.tip.x) / (p.right.y - p.tip.y);
    assert.ok(Number.isFinite(slope) && slope > 0);
  }
});

test('the fixed world apex becomes visible at the end of the climb', () => {
  for (const rect of [
    { left: 230, top: 120, width: 1200, height: 660 },
    { left: 40, top: 86, width: 900, height: 495 },
    { left: 20, top: 72, width: 720, height: 396 },
  ]) {
    assert.ok(surroundGeometry(rect, 920, 1000).tip.y < 0);
    for (const y of [-48, -163, -370]) {
      const p = surroundGeometry(rect, 920, y);
      assert.ok(p.tip.y >= 12 && p.tip.y < rect.top + rect.height);
      assert.equal(p.tip.x, rect.left + rect.width / 2);
    }
    let previous = surroundGeometry(rect, 920, 420).tip.y;
    for (let y = 419; y >= -48; y--) {
      const next = surroundGeometry(rect, 920, y).tip.y;
      assert.ok(next >= previous - 1e-8, 'the apex enters continuously');
      assert.ok(next - previous < 10, 'no sudden reveal');
      previous = next;
    }
  }
});

test('background silhouette, stone clipping and collision limits share fixed world geometry', () => {
  const rect = { left: 200, top: 86, width: 900, height: 495 },
    scale = rect.width / 1200;
  for (const cameraY of [-160, 0, 620, 1940]) {
    const p = surroundGeometry(rect, 920, cameraY);
    const slope = (p.right.x - p.tip.x) / (p.right.y - p.tip.y);
    for (const y of [-200, -40, 300]) {
      const screenY = rect.top + (330 + y - cameraY) * scale;
      const edge = p.tip.x - (screenY - p.tip.y) * slope;
      const worldLeft = INTERIOR.center - outerHalfWidth(y);
      assert.ok(Math.abs(edge - (rect.left + (worldLeft - 720) * scale)) < 1e-8);
    }
  }
});
