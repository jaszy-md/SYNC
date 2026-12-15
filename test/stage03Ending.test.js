import test from 'node:test';
import assert from 'node:assert/strict';
import { mountTransitionVideo } from '../src/ui/transitionVideo.js';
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
test('regular completion presents three stages and individual diamond states; secret fallback remains navigable', () => {
  const html = levelCompleteView({}, { blue: true, green: false, gold: true });
  assert.match(html, /LEVEL 1 COMPLETED/);
  for (const n of ['01', '02', '03']) assert.match(html, new RegExp('Stage ' + n));
  assert.match(html, /green: false/);
  assert.match(html, /Ready for Level 2!/);
  const secret = secretEndingView({});
  assert.match(secret, /data-video-fallback/);
  assert.match(secret, /main-menu/);
  assert.doesNotMatch(secret, /id="enter-destination"/);
});
