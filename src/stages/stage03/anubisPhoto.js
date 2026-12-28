// Keep the supplied original intact; facing and portrait crop are presentation only.
let photo;
export function drawAnubisPhoto(ctx, x, bottom, width, height, portrait = false) {
  if (!photo && typeof Image !== 'undefined') {
    photo = new Image();
    photo.src = new URL('../../../public/assets/images/stage03/anubis.png', import.meta.url).href;
  }
  if (!photo?.complete || !photo.naturalWidth) return;
  const sx = photo.naturalWidth * 0.26,
    sw = photo.naturalWidth * 0.45,
    sh = portrait ? photo.naturalHeight * 0.48 : photo.naturalHeight;
  const scale = Math.min(width / sw, height / sh);
  width = sw * scale;
  height = sh * scale;
  ctx.save();
  ctx.translate(x + width / 2, bottom - height);
  ctx.scale(-1, 1);
  ctx.drawImage(photo, sx, 0, sw, sh, 0, 0, width, height);
  ctx.restore();
}
