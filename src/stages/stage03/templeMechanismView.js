import { polygon } from './egyptAssets.js';
export function drawSaw(ctx, saw, time) {
  if (!saw) return;
  const { x, y, r } = saw;
  ctx.save();
  ctx.strokeStyle = '#493b22';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x, 135);
  ctx.lineTo(x, 355);
  ctx.stroke();
  ctx.strokeStyle = '#efcf68';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.translate(x, y);
  ctx.rotate(time * 3);
  const teeth = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2,
      rad = i % 3 === 0 ? r : r - 7;
    teeth.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  polygon(ctx, teeth, '#bec9cb', '#f1e8b3');
  ctx.fillStyle = '#414e54';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.57, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e7be5b';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#879291';
  ctx.fillRect(-10, -5, 20, 10);
  ctx.fillStyle = '#192e36';
  ctx.fillRect(-3, -8, 6, 16);
  ctx.restore();
}
export function templeBand(ctx, x, y, w) {
  ctx.fillStyle = '#168e99';
  ctx.fillRect(x, y, w, 12);
  ctx.fillStyle = '#f9d16b';
  ctx.fillRect(x, y, w, 2);
  ctx.fillRect(x, y + 11, w, 2);
  ctx.strokeStyle = '#edd071';
  ctx.lineWidth = 1;
  for (let i = x + 3; i < x + w - 12; i += 18) {
    ctx.beginPath();
    ctx.moveTo(i, y + 10);
    ctx.lineTo(i, y + 3);
    ctx.lineTo(i + 12, y + 3);
    ctx.lineTo(i + 12, y + 8);
    ctx.lineTo(i + 5, y + 8);
    ctx.lineTo(i + 5, y + 6);
    ctx.stroke();
  }
}
export function drawStaff(ctx, x, y, time, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#244f59';
  ctx.fillRect(-3, -8, 6, 47);
  ctx.strokeStyle = '#e6c45f';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) ctx.strokeRect(-5, 5 + i * 7, 10, 3);
  const glow = ctx.createRadialGradient(0, -29, 1, 0, -29, 32);
  glow.addColorStop(0, '#fff8c5bb');
  glow.addColorStop(1, '#ffb83b00');
  ctx.fillStyle = glow;
  ctx.fillRect(-32, -61, 64, 64);
  ctx.fillStyle = '#fff3a2';
  ctx.shadowColor = '#ffd15b';
  ctx.shadowBlur = 13;
  ctx.fillRect(-5, -41, 10, 23);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#235b64';
  ctx.strokeStyle = '#e3c66e';
  ctx.lineWidth = 3;
  for (const yy of [-47, -14]) {
    ctx.fillRect(-16, yy, 32, 8);
    ctx.strokeRect(-16, yy, 32, 8);
  }
  ctx.fillRect(-16, -42, 5, 27);
  ctx.fillRect(11, -42, 5, 27);
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = '#fff0a3';
    ctx.beginPath();
    ctx.arc(-9 + i * 9, -43, 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  polygon(
    ctx,
    [
      [0, -5],
      [9, 0],
      [0, 9],
      [-9, 0],
    ],
    '#26717b',
    '#eecb67',
  );
  ctx.fillStyle = '#f9e48e';
  ctx.fillRect(-1, -1, 2, 3);
  ctx.restore();
}
