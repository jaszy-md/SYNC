// "TASK 01 / COMPLETE!" style banner on the canvas, fading in and out over six seconds.
// Shared by all stages; t is the time in seconds since the task was completed.
export const TASK_BANNER_TIME = 6;

export function drawTaskBanner(ctx, { title, subtitle }, t, width) {
  const alpha = Math.min(1, t * 3, Math.max(0, (TASK_BANNER_TIME - t) * 1.5));
  if (!(alpha > 0)) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0d1a12d9';
  ctx.strokeStyle = '#b9f27c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(width / 2 - 190, 104, 380, 64, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b9f27c';
  ctx.font = '700 13px ui-monospace, monospace';
  ctx.fillText(title, width / 2, 128);
  ctx.fillStyle = '#eff4e6';
  ctx.font = '800 20px ui-monospace, monospace';
  ctx.fillText(subtitle, width / 2, 154);
  ctx.restore();
}

export const taskLabel = (n) => `TASK ${String(n).padStart(2, '0')}`;
