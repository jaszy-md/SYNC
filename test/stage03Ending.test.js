import test from 'node:test';
import assert from 'node:assert/strict';
import { mountTransitionVideo } from '../src/ui/transitionVideo.js';
import { access, readFile } from 'node:fs/promises';
import { fillCodeTablet, LEVEL5_FILE, loadLevel5 } from '../src/ui/level5Access.js';
import { PIXEL_CHANGE_TIME, pixelBlocks, pixelStage } from '../src/ui/pixelChange.js';
import { coverPage, createShards, pageShake } from '../src/ui/worldGate.js';
import { FINALE } from '../src/stages/stage03/tomb/summit.js';
import { levelCompleteView, secretEndingView } from '../src/ui/screens/egyptEndingScreen.js';
function fixture(play = () => Promise.resolve()) {
  const video = new EventTarget();
  Object.assign(video, {
    hidden: true,
    play,
    pause() {
      this.paused = true;
    },
    removeAttribute() {
      delete this.src;
    },
    load() {},
  });
  const fallback = { hidden: true };
  const root = { querySelector: (s) => (s === 'video' ? video : fallback) };
  return { video, fallback, root };
}
test('missing and broken video sources show a real fallback without blocking or losing progress', () => {
  for (const src of [null, '/missing-real-film.mp4']) {
    const f = fixture();
    const media = mountTransitionVideo(f.root, { src });
    if (src) f.video.dispatchEvent(new Event('error'));
    assert.equal(f.video.hidden, true);
    assert.equal(f.fallback.hidden, false);
    media.stop();
    assert.equal(f.video.paused, true);
  }
});
test('video plays a configured source, handles browser autoplay rejection and cleans up ended listeners', async () => {
  const f = fixture(() => Promise.reject(new Error('Autoplay blocked')));
  let ended = 0;
  const media = mountTransitionVideo(f.root, { src: '/film.mp4', onEnded: () => ended++ });
  await new Promise((r) => setImmediate(r));
  assert.equal(f.video.src, '/film.mp4');
  assert.equal(f.video.controls, true);
  f.video.dispatchEvent(new Event('ended'));
  assert.equal(ended, 1);
  media.stop();
  f.video.dispatchEvent(new Event('ended'));
  assert.equal(ended, 1);
  assert.equal(f.video.src, undefined);
});
test('video handles synchronous playback failures and absent media containers', () => {
  const f = fixture(() => {
    throw new Error('Unsupported media');
  });
  mountTransitionVideo(f.root, { src: '/film.mp4' });
  assert.equal(f.fallback.hidden, false);
  assert.doesNotThrow(() => mountTransitionVideo(null).stop());
});
test('regular completion presents three stages and individual diamond states', () => {
  const html = levelCompleteView({}, { blue: true, green: false, gold: true });
  assert.match(html, /LEVEL 1 COMPLETED/);
  for (const n of ['01', '02', '03']) assert.match(html, new RegExp('Stage ' + n));
  assert.match(html, /green: false/);
  assert.match(html, /Ready for Level 2!/);
});
test('three diamonds give access to Level 5 with a code from the JSON file', async () => {
  const html = secretEndingView({});
  assert.match(html, /aria-label="Access to Level 5"/);
  assert.match(html, /main-menu/);
  assert.match(html, /replay/);
  assert.doesNotMatch(html, /id="enter-destination"|ANOTHER WORLD/);
  assert.match(secretEndingView({ enter() {} }), /id="enter-destination"/);
  const text = await readFile(new URL('../public' + LEVEL5_FILE, import.meta.url), 'utf8');
  const config = await loadLevel5(async () => ({ json: async () => JSON.parse(text) }));
  assert.deepEqual(config, JSON.parse(text));
  for (const file of [config.filmWereld, config.beeldWereld])
    await access(new URL('../public' + file, import.meta.url));
  // A broken file still leaves a working screen.
  const broken = await loadLevel5(async () => ({ json: async () => JSON.parse('{') }));
  assert.equal(broken.filmWereld, '/assets/level5/wereld.mp4');
  const node = { innerHTML: '' };
  await fillCodeTablet({ querySelector: () => node }, async () => ({ ...config, code: 'RA <7>' }));
  assert.match(node.innerHTML, /<b>R<\/b><b>A<\/b><\/span><span class="code-part"><b>&lt;<\/b>/);
});
test('the burst covers the page without gaps and the picture covers every page shape', () => {
  const shards = createShards();
  const area = (pts) =>
    Math.abs(
      pts.reduce((sum, [x, y], i) => {
        const [nx, ny] = pts[(i + 1) % pts.length];
        return sum + x * ny - nx * y;
      }, 0) / 2,
    );
  const outer = shards.filter((s) => s.ring === 4).map((s) => s.points[1]);
  const total = shards.reduce((sum, s) => sum + area(s.points), 0);
  assert.ok(Math.abs(total - area(outer)) < 0.01);
  for (const [w, h] of [
    [1280, 720],
    [2560, 1080],
    [800, 1100],
    [390, 844],
  ]) {
    const c = coverPage(w, h);
    assert.ok(c.x <= 0 && c.y <= 0);
    assert.ok(c.x + 1200 * c.scale >= w - 0.01 && c.y + 660 * c.scale >= h - 0.01);
  }
  assert.equal(pageShake(0), 0);
  assert.ok(pageShake(FINALE.wide) > 0);
  assert.equal(pageShake(FINALE.world), 0);
});
test('after the burst every pixel gets finer and the picture is sharp before the end screen', () => {
  for (const distance of [0, 0.5, 1]) {
    let before = 0;
    for (let age = -1; age <= PIXEL_CHANGE_TIME + 0.01; age += 0.02) {
      const { level } = pixelStage(age, distance, 1);
      assert.ok(level === before || level === before + 1);
      before = level;
    }
    assert.equal(before, 4);
  }
  assert.ok(FINALE.change + PIXEL_CHANGE_TIME <= FINALE.end);
  // Only the visible parts of a character blow away.
  const data = new Uint8ClampedArray([10, 20, 90, 255, 0, 0, 0, 0]);
  assert.deepEqual(pixelBlocks({ data, width: 2, height: 1 }), [
    { col: 0, row: 0, color: 'rgb(10, 20, 90)' },
  ]);
});
