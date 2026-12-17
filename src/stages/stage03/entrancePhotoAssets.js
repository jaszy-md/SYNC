import { drawEntranceSymbol } from './entranceSymbols.js';
const urls = {
  hare: new URL('../../../public/assets/images/stage03/entrance/hare.png', import.meta.url).href,
  lock: new URL('../../../public/assets/images/stage03/entrance/lock.png', import.meta.url).href,
  danger: new URL('../../../public/assets/images/stage03/entrance/danger.png', import.meta.url)
    .href,
};
const photos = new Map();
// Original files stay intact. Normalize once to a small, equally cropped square texture.
function loadPhoto(id) {
  if (typeof Image !== 'undefined' && !photos.has(id)) {
    const image = new Image(),
      entry = { image, texture: null };
    photos.set(id, entry);
    let finish;
    entry.ready = new Promise((resolve) => {
      finish = resolve;
    });
    image.onload = () => {
      const tile = document.createElement('canvas');
      tile.width = tile.height = 512;
      const g = tile.getContext('2d');
      g.fillStyle = '#be893f';
      g.fillRect(0, 0, 512, 512);
      const side = Math.min(image.naturalWidth, image.naturalHeight) * 0.92;
      g.drawImage(
        image,
        (image.naturalWidth - side) / 2,
        (image.naturalHeight - side) / 2,
        side,
        side,
        0,
        0,
        512,
        512,
      );
      entry.texture = tile;
      finish(true);
    };
    image.onerror = () => finish(false);
    image.src = urls[id];
  }
  return photos.get(id);
}
export async function preloadEntrancePhotos() {
  if (typeof Image === 'undefined') return false;
  return (await Promise.all(Object.keys(urls).map((id) => loadPhoto(id).ready))).every(Boolean);
}
export function drawEntrancePhoto(ctx, id, x, y, size) {
  loadPhoto(id);
  const tile = photos.get(id)?.texture;
  if (tile) ctx.drawImage(tile, x - size / 2, y - size / 2, size, size);
  else drawEntranceSymbol(ctx, id, x, y, size, '#ecd297');
}
