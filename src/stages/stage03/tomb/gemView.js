import { polygon } from '../egyptAssets.js';
export function drawGem(ctx, x, y, size, { color, light }) {
  ctx.save();
  ctx.lineWidth = 1.5;
  polygon(
    ctx,
    [
      [x - size * 0.6, y - size * 0.7],
      [x + size * 0.6, y - size * 0.7],
      [x + size, y - size * 0.15],
      [x, y + size],
      [x - size, y - size * 0.15],
    ],
    color,
    '#0007',
  );
  polygon(
    ctx,
    [
      [x - size * 0.6, y - size * 0.7],
      [x + size * 0.6, y - size * 0.7],
      [x + size * 0.35, y - size * 0.15],
      [x - size * 0.35, y - size * 0.15],
    ],
    light,
  );
  ctx.globalAlpha *= 0.45;
  polygon(
    ctx,
    [
      [x - size * 0.35, y - size * 0.15],
      [x + size * 0.35, y - size * 0.15],
      [x, y + size],
    ],
    light,
  );
  ctx.restore();
}
