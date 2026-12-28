import { egyptAssets as a, polygon } from './egyptAssets.js';
// Stage 03 presentation backdrop: no jungle assets, coordinates or camera state.
export function drawEgyptBackdrop(ctx, w = 1200, h = 660, time = 0) {
  ctx.save();
  ctx.scale(w / 1200, h / 660);
  const g = ctx.createLinearGradient(0, 0, 0, 660);
  g.addColorStop(0, '#28334a');
  g.addColorStop(0.65, '#be8260');
  g.addColorStop(1, '#e1bd83');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1200, 660);
  ctx.fillStyle = '#ffe2a6';
  ctx.beginPath();
  ctx.arc(435, 230, 65, 0, Math.PI * 2);
  ctx.fill();
  polygon(
    ctx,
    [
      [340, 580],
      [575, 270],
      [810, 580],
    ],
    '#af8e60',
  );
  polygon(
    ctx,
    [
      [575, 270],
      [650, 580],
      [810, 580],
    ],
    '#826745',
  );
  a.pyramid(ctx);
  polygon(
    ctx,
    [
      [0, 560],
      [200, 530],
      [530, 570],
      [800, 540],
      [1200, 580],
      [1200, 660],
      [0, 660],
    ],
    '#cba56d',
  );
  for (const x of [70, 400]) {
    a.sandstone(ctx, x, 440, 35, 140);
    a.sandstone(ctx, x - 7, 420, 130, 25);
    a.glyph(ctx, x + 17, 470, 'eye');
  }
  for (let i = 0; i < 50; i++) {
    ctx.fillStyle = '#f5d39955';
    ctx.fillRect((i * 127 + time * 17) % 1200, 460 + ((i * 31) % 190), 5, 1);
  }
  ctx.restore();
}
