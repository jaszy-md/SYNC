import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage3 } from '../src/stages/stage03/stage03.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
const make = (options) => new Stage3(CHARACTERS.slice(0, 2), undefined, undefined, options);
for (const fps of [30, 60, 120])
  test(`respawn camera follows the returned player upward without a false pull at ${fps} fps`, () => {
    const s = make({ platforms: [{ x: 1000, y: 1650, w: 240, h: 16 }] });
    s.devSkip('lower');
    s.scales.done = true;
    s.scales.gateProgress = 1;
    Object.assign(s.players[1], { x: 1070, y: 1650 - s.players[1].h, grounded: true });
    Object.assign(s.players[0], { x: 1870, y: 2500 - s.players[0].h, grounded: false, vy: 350 });
    s.camera.y = 2330;
    s.camera.focus = 0;
    s.capturePreviousFrame();
    let followed = false;
    for (let i = 0; i < fps * 6; i++) {
      const before = s.camera.y;
      s.update(1 / fps, [{}, {}]);
      if (s.respawnView) {
        followed = true;
        assert.equal(s.tether.countdown, null);
        assert.equal(s.tether.pull, null);
        assert.ok(Math.abs(s.camera.y - before) < 2300 / fps);
      }
    }
    assert.equal(followed, true);
    assert.ok(s.camera.y < 1800);
    assert.equal(s.respawnView, null);
    assert.equal(s.tether.countdown, null);
    assert.equal(s.tether.pull, null);
    assert.equal(s.health[0].value, 3);
    for (const p of s.players) {
      const q = s.camera.point(p);
      assert.ok(q.y >= 78 && q.y + q.h <= 620);
      assert.equal(p.y + p.h, 1650);
    }
  });
