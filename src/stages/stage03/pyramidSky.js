// The same viewport-aligned sky is used inside and outside the game canvas.
export function drawPyramidSky(ctx, area, top = area.y, bottom = area.y + area.h) {
  const sky = ctx.createLinearGradient(0, top, 0, bottom);
  sky.addColorStop(0, '#2c3546');
  sky.addColorStop(1, '#c7a375');
  ctx.fillStyle = sky;
  ctx.fillRect(area.x, area.y, area.w, area.h);
}
