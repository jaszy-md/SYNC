import { polygon } from './egyptAssets.js';
import { CROWN } from './foundationLayout.js';
import { PYRAMID_DIM } from './pyramidPalette.js';

const GOLD = 92;
// The point is painted by the same code inside and around the game window, so the outline runs
// on without a break wherever the camera is. `scale` is the size of one world pixel.
export function drawPyramidEdges(ctx, tip, bottomY, scale = 1) {
  const half = (bottomY - tip.y) * CROWN.slope;
  if (half <= 0) return;
  ctx.save();
  ctx.lineWidth = 3 * scale;
  ctx.lineJoin = 'round';
  for (const color of ['#dcc28b', PYRAMID_DIM]) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(tip.x - half, bottomY);
    ctx.lineTo(tip.x, tip.y);
    ctx.lineTo(tip.x + half, bottomY);
    ctx.stroke();
  }
  ctx.restore();
}
export function drawCapstone(ctx, tip, scale = 1, charge = 0) {
  const at = (dx, dy) => [tip.x + dx * scale, tip.y + dy * scale];
  const half = GOLD * CROWN.slope;
  ctx.save();
  if (charge) {
    ctx.shadowColor = '#ffe08a';
    ctx.shadowBlur = 60 * charge * scale;
  }
  polygon(ctx, [at(0, 0), at(half, GOLD), at(-half, GOLD)], '#d9ad4a');
  ctx.restore();
  polygon(ctx, [at(0, 0), at(half, GOLD), at(half * 0.24, GOLD)], '#a87a2caa');
  polygon(ctx, [at(0, 0), at(20 * CROWN.slope, 20), at(-20 * CROWN.slope, 20)], '#fff0b8');
  // Two courses, in line with the stones below.
  ctx.fillStyle = '#6d4c1b';
  ctx.fillRect(...at(-half, GOLD - 3), half * 2 * scale, 3 * scale);
  ctx.fillRect(...at(-half * 0.55, GOLD * 0.55), half * 1.1 * scale, 1.5 * scale);
  ctx.save();
  ctx.lineWidth = 2 * scale;
  ctx.strokeStyle = '#f6dc93';
  ctx.beginPath();
  ctx.moveTo(...at(-half, GOLD));
  ctx.lineTo(...at(0, 0));
  ctx.stroke();
  ctx.restore();
}
