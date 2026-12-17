import { drawEntranceSymbol } from './entranceSymbols.js';
const urls = {
  hare: new URL('../../../public/assets/images/stage03/entrance/hare.png', import.meta.url).href,
  lock: new URL('../../../public/assets/images/stage03/entrance/lock.png', import.meta.url).href,
  danger: new URL('../../../public/assets/images/stage03/entrance/danger.png', import.meta.url)
    .href,
};
const photos = new Map();
// Original files stay intact. Normalize once to a small, equally cropped square texture.
export function drawEntrancePhoto(ctx, id, x, y, size) {
  if (typeof Image !== 'undefined' && !photos.has(id)) {
    const image = new Image(),
      entry = { image, texture: null };
    photos.set(id, entry);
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
    };
    image.src = urls[id];
  }
  const tile = photos.get(id)?.texture;
  if (tile) ctx.drawImage(tile, x - size / 2, y - size / 2, size, size);
  else drawEntranceSymbol(ctx, id, x, y, size, '#ecd297');
}
