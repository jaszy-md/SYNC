import { WORLD, TITLES, door } from './stage03Layout.js';

export function drawEgypt(ctx, stage) {
  ctx.fillStyle = '#17242b';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.fillStyle = '#b89c72';
  stage.solids.forEach(({ x, y, w, h }) => ctx.fillRect(x, y, w, h));
  ctx.strokeStyle = '#72d9e3';
  ctx.strokeRect(door.x, door.y, door.w, door.h);
  ctx.fillStyle = '#efdbac';
  ctx.textAlign = 'center';
  ctx.font = '700 22px monospace';
  ctx.fillText(TITLES[stage.room], 600, 86);
}
