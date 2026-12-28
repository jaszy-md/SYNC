import { CROSSING, LAND, WORLD } from '../stage02Layout.js';

// After the secret task the chasm no longer leads to the gate: a creature in the depths spits
// the player back onto the near bank. Timeline in seconds from the moment the player drops in.
export const SPIT = { rise: 0.55, open: 0.85, launch: 0.85, fly: 0.7, end: 2.2 };
const MOUTH_X = (CROSSING.left + CROSSING.right) / 2;
const BOTTOM = WORLD.height + 30;
const PEAK = WORLD.height - 120;

export function spitPose(t, player) {
  const k = Math.min(1, Math.max(0, (t - SPIT.launch) / SPIT.fly));
  const from = { x: MOUTH_X - player.w / 2, y: PEAK - 10 };
  const to = { x: LAND.nearBank.x + LAND.nearBank.w - 70, y: LAND.nearBank.y - player.h };
  return {
    x: from.x + (to.x - from.x) * k,
    // Parabolic arc that peaks well above the bank.
    y: from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * 170,
    done: k >= 1,
  };
}

function headY(t) {
  if (t < SPIT.rise) return BOTTOM - (BOTTOM - PEAK) * (t / SPIT.rise) ** 0.6;
  if (t < SPIT.end - 0.6) return PEAK + Math.sin(t * 9) * 2;
  return PEAK + (BOTTOM - PEAK) * Math.min(1, (t - (SPIT.end - 0.6)) / 0.6);
}

export function drawChasmMonster(ctx, t) {
  if (t < 0 || t > SPIT.end) return;
  const y = headY(t);
  const open = t < SPIT.open ? 0.15 : Math.max(0.15, 1 - (t - SPIT.open) / 0.5);
  ctx.save();
  ctx.beginPath();
  ctx.rect(CROSSING.left, LAND.nearBank.y, CROSSING.right - CROSSING.left, WORLD.height);
  ctx.clip();
  const x = MOUTH_X;
  // Mossy body
  ctx.fillStyle = '#2f4a2a';
  ctx.beginPath();
  ctx.moveTo(x - 62, BOTTOM + 40);
  ctx.quadraticCurveTo(x - 66, y + 10, x, y);
  ctx.quadraticCurveTo(x + 66, y + 10, x + 62, BOTTOM + 40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4f7a3a';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 20 - 8, y + 14 + Math.abs(i) * 6);
    ctx.lineTo(x + i * 20, y - 6 + Math.abs(i) * 6);
    ctx.lineTo(x + i * 20 + 8, y + 14 + Math.abs(i) * 6);
    ctx.fill();
  }
  // Mouth
  const mouthH = 8 + open * 34;
  ctx.fillStyle = '#140c0a';
  ctx.beginPath();
  ctx.moveTo(x - 34, y + 46);
  ctx.quadraticCurveTo(x, y + 46 + mouthH * 2, x + 34, y + 46);
  ctx.quadraticCurveTo(x, y + 46 - mouthH * 0.3, x - 34, y + 46);
  ctx.fill();
  ctx.fillStyle = '#e9e2c8';
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 9 - 3, y + 46);
    ctx.lineTo(x + i * 9, y + 52);
    ctx.lineTo(x + i * 9 + 3, y + 46);
    ctx.fill();
  }
  // Glowing eyes
  ctx.fillStyle = '#f5c84a';
  ctx.shadowColor = '#f5c84a';
  ctx.shadowBlur = 10;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + side * 22, y + 28, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#140c0a';
  for (const side of [-1, 1]) ctx.fillRect(x + side * 22 - 1.5, y + 23, 3, 10);
  ctx.restore();
}
