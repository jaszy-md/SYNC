import { polygon } from '../egyptAssets.js';
import { GEMS } from './riddle.js';
import { STONE } from './trapHazards.js';
import { WARNING } from './gemTraps.js';
import { CHAMBER as C } from './tombLayout.js';

const clamp = (v) => Math.max(0, Math.min(1, v));
export function drawScarabs(ctx, s, swarm) {
  for (const b of swarm.all) {
    const dead = b.brokenAt === null ? 0 : (s.time - b.brokenAt) / 0.5,
      step = Math.sin(s.time * 38 + b.x * 0.1);
    ctx.save();
    ctx.globalAlpha = clamp(1 - dead);
    ctx.translate(b.x + b.w / 2, b.y + b.h);
    ctx.scale(b.dir, 1 - dead * 0.7);
    ctx.shadowColor = '#5dffa0';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = '#0c2a1c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const x = -9 + i * 9,
        swing = (i % 2 ? step : -step) * 4;
      ctx.moveTo(x, -7);
      ctx.lineTo(x + swing, 0);
    }
    // Pincers in front.
    ctx.moveTo(14, -9);
    ctx.quadraticCurveTo(21, -13, 20, -5 + step);
    ctx.stroke();
    ctx.fillStyle = '#1f8a56';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-2, -9, 15, 10, 0, Math.PI, 0);
    ctx.lineTo(13, -6);
    ctx.lineTo(-17, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#7dffb9';
    ctx.fillRect(-9, -16, 8, 2);
    ctx.strokeStyle = '#0c2a1c';
    ctx.beginPath();
    ctx.moveTo(6, -18);
    ctx.lineTo(6, -6);
    ctx.stroke();
    ctx.fillStyle = '#ff5a3c';
    ctx.fillRect(10, -13, 3, 3);
    ctx.restore();
  }
}
// Drawn over the screen, so the warnings also show in the dark.
export function drawFallingStones(ctx, s) {
  const { stones, kind } = s.tomb.traps,
    color = GEMS[kind]?.color ?? '#ffb45a',
    o = s.camera.point({ x: 0, y: 0 });
  ctx.save();
  ctx.translate(o.x, o.y);
  for (const stone of stones.all) {
    const { x, y, age, brokenAt } = stone;
    if (brokenAt !== null) {
      const k = (age - brokenAt) / 0.7;
      ctx.globalAlpha = 1 - k;
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = i % 2 ? '#8a5a30' : '#b98350';
        const size = 5 + (i % 3) * 4;
        ctx.fillRect(
          x + (i - 4) * (6 + k * 16) - size / 2,
          C.floor - size - Math.sin(Math.min(1, k * 1.3) * Math.PI) * (14 + (i % 4) * 9),
          size,
          size,
        );
      }
      ctx.globalAlpha = 1;
      continue;
    }
    const near = clamp(age / STONE.warn);
    ctx.globalAlpha = 0.35 + near * 0.5;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, C.floor - 2, 14 + near * 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Grit trickles down from the crack that opens.
    ctx.fillStyle = '#e8b878';
    for (let i = 0; i < 8; i++) {
      const drop = (age * 1.5 + i * 0.13) % 1;
      ctx.fillRect(x - 14 + ((i * 11) % 28), C.camera - 330 + drop * 420, 3, 6);
    }
    ctx.globalAlpha = 1;
    if (age < STONE.warn) continue;
    const w = STONE.w / 2,
      h = STONE.h;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 2;
    polygon(
      ctx,
      [
        [x - w, y + 8],
        [x - w + 11, y],
        [x + w - 7, y + 3],
        [x + w, y + h - 11],
        [x + w - 13, y + h],
        [x - w + 6, y + h - 4],
      ],
      '#9a6736',
      '#3a2110',
    );
    ctx.shadowBlur = 0;
    polygon(
      ctx,
      [
        [x - w, y + 8],
        [x - w + 11, y],
        [x + w - 7, y + 3],
        [x + 2, y + 13],
      ],
      '#c9935a',
    );
  }
  ctx.restore();
}
// The moment of dread: the edges of the room pulse in the colour of the wrong gem.
export function drawTrapWarning(ctx, s) {
  const { traps } = s.tomb;
  if (!traps.warning) return;
  const { color } = GEMS[traps.kind],
    k = 1 + traps.t / WARNING,
    pulse = s.motion?.matches ? 0.6 : 0.45 + Math.sin(k * Math.PI * 5) * 0.3;
  ctx.save();
  ctx.globalAlpha = pulse;
  const edge = ctx.createRadialGradient(600, 330, 230, 600, 330, 700);
  edge.addColorStop(0, color + '00');
  edge.addColorStop(1, color);
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, 1200, 660);
  ctx.restore();
}
