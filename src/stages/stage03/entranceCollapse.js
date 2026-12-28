import { ENTRANCE as E } from './foundationLayout.js';

export const COLLAPSE_END = 1.6;
export const LOCK_RESTART_DELAY = 3;
const clamp = (v) => Math.max(0, Math.min(1, v));

// Fixed stone shapes and trajectories keep the collapse reproducible at every frame rate.
export const collapseStones = Array.from({ length: 18 }, (_, i) => {
  const row = Math.floor(i / 3),
    col = i % 3;
  return {
    x: E.gate.x - 7 + col * 37 + (row % 2 ? -3 : 0),
    y: E.gate.y + E.gate.h - 12 - row * 28,
    w: 40,
    h: 30,
    delay: row * 0.13 + col * 0.045,
    turn: Math.sin(i * 3.7) * 0.6,
  };
});

export function collapsePose(stone, age, reduced = false) {
  const t = clamp((age - stone.delay) / 0.65);
  return {
    x: stone.x,
    y: reduced ? stone.y : stone.y - (1 - t * t) * (200 + (E.gate.y + E.gate.h - stone.y)),
    angle: reduced ? 0 : stone.turn * (1 - t),
    alpha: reduced ? t : age >= stone.delay ? 1 : 0,
    landed: t === 1,
  };
}

export function drawEntranceCollapse(ctx, age, reduced = false) {
  ctx.save();
  for (const [i, stone] of collapseStones.entries()) {
    const p = collapsePose(stone, age, reduced);
    if (!p.alpha) continue;
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.beginPath();
    ctx.moveTo(-stone.w / 2 + 5, -stone.h / 2);
    ctx.lineTo(stone.w / 2 - 2, -stone.h / 2 + 2);
    ctx.lineTo(stone.w / 2, stone.h / 2 - 3);
    ctx.lineTo(-stone.w / 2 + 1, stone.h / 2);
    ctx.lineTo(-stone.w / 2 - 2, -stone.h / 2 + 7);
    ctx.closePath();
    ctx.shadowColor = '#30291c';
    ctx.shadowOffsetY = 3;
    ctx.shadowBlur = 3;
    ctx.fillStyle = ['#9a8151', '#b69b61', '#887443', '#c2a969'][i % 4];
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = '#655334';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = '#ddc286';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-stone.w / 2 + 6, -stone.h / 2 + 3);
    ctx.lineTo(stone.w / 2 - 5, -stone.h / 2 + 5);
    ctx.moveTo(-7, -6);
    ctx.lineTo(-2, 1);
    ctx.lineTo(-5, 8);
    ctx.stroke();
    ctx.restore();
  }
  if (!reduced) {
    for (let i = 0; i < 32; i++) {
      const t = (age - 0.35 - (i % 8) * 0.12) / 1.1;
      if (t <= 0 || t >= 1) continue;
      ctx.globalAlpha = (1 - t) * 0.55;
      ctx.fillStyle = '#d2b778';
      ctx.beginPath();
      ctx.ellipse(
        E.gate.x + ((i * 43) % E.gate.w) + Math.sin(i) * t * 38,
        E.gate.y + E.gate.h - t * 45,
        5 + t * 12,
        3 + t * 6,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  ctx.restore();
}
