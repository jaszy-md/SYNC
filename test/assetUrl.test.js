import test from 'node:test';
import assert from 'node:assert/strict';
import { assetUrl } from '../src/core/assetUrl.js';

test('public assets use the deployment base without changing external or prefixed URLs', () => {
  for (const resource of [
    'images/player.png',
    'sounds/jump.wav',
    'level5/wereld.mp4',
    'hints/hint.json',
  ]) {
    assert.equal(assetUrl('/assets/' + resource, '/SYNC/'), '/SYNC/assets/' + resource);
    assert.equal(assetUrl('/assets/' + resource, '/'), '/assets/' + resource);
    assert.equal(assetUrl('/assets/' + resource, '/SYNC'), '/SYNC/assets/' + resource);
  }
  for (const url of [
    'https://example.com/video.mp4',
    '/SYNC/assets/image.png',
    'data:image/png;base64,abc',
    'relative.png',
  ]) {
    assert.equal(assetUrl(url, '/SYNC/'), url);
  }
});
