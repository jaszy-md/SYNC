import {
  WORLD,
  PYRAMID as P,
  STAIRS,
  ENTRANCE as E,
  leftWall,
  rightWall,
} from './foundationLayout.js';
import { polygon } from './egyptAssets.js';
export function drawSahara(ctx, s) {
  const g = ctx.createLinearGradient(0, 950, 0, WORLD.ground);
  g.addColorStop(0, '#28364a');
  g.addColorStop(0.58, '#b67e63');
  g.addColorStop(1, '#ead09a');
  ctx.fillStyle = g;
  ctx.fillRect(-1200, 500, 5400, 2500);
  ctx.fillStyle = '#ffe0a6';
  ctx.beginPath();
  ctx.arc(340, 2150, 70, 0, Math.PI * 2);
  ctx.fill();
  for (const [x, w, h] of [
    [80, 460, 340],
    [390, 590, 440],
    [2200, 480, 330],
  ]) {
    polygon(
      ctx,
      [
        [x, 2530],
        [x + w * 0.52, 2530 - h],
        [x + w, 2530],
      ],
      '#b69977',
    );
    polygon(
      ctx,
      [
        [x + w * 0.52, 2530 - h],
        [x + w * 0.65, 2530],
        [x + w, 2530],
      ],
      '#998064',
    );
  }
  for (let layer = 0; layer < 3; layer++) {
    const points = [[-900, 2700]];
    for (let x = -900; x <= 3900; x += 80)
      points.push([x, 2500 + layer * 40 + Math.sin(x * 0.004 + layer * 2) * 28]);
    points.push([3900, 2800]);
    polygon(ctx, points, ['#c8a576', '#d7b783', '#e6c690'][layer]);
  }
}
function triangle(ctx) {
  ctx.beginPath();
  ctx.moveTo(P.left, P.ground);
  ctx.lineTo(P.center, P.tip);
  ctx.lineTo(P.right, P.ground);
  ctx.closePath();
}
function drawStairs(ctx, s, r) {
  const dir = Math.sign(r.x1 - r.x0),
    pts = [
      [r.x0 - dir * 30, r.bottom],
      [r.x0, r.bottom],
    ];
  for (let i = 1; i <= r.steps; i++) {
    const x = r.x0 + ((r.x1 - r.x0) * i) / r.steps;
    pts.push([x, r.bottom - (i - 1) * r.rise], [x, r.bottom - i * r.rise]);
  }
  pts.push(
    [r.x1 + dir * 30, r.y],
    [r.x1 + dir * 30, r.bottom + 18],
    [r.x0 - dir * 30, r.bottom + 18],
  );
  polygon(ctx, pts, '#aa8e59', '#e4c78c');
  ctx.save();
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.clip();
  ctx.strokeStyle = '#6d583e88';
  ctx.lineWidth = 1;
  for (let y = r.y + 22; y < r.bottom + 20; y += 24) {
    ctx.beginPath();
    ctx.moveTo(r.x, y);
    ctx.lineTo(r.x + r.w, y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#efd49e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < r.steps; i++) {
    const x = r.x0 + ((r.x1 - r.x0) * i) / r.steps,
      n = r.x0 + ((r.x1 - r.x0) * (i + 1)) / r.steps,
      y = r.bottom - i * r.rise;
    ctx.moveTo(x, y);
    ctx.lineTo(n, y);
  }
  ctx.stroke();
}
export function drawFoundation(ctx, s) {
  drawSahara(ctx, s);
  ctx.save();
  triangle(ctx);
  ctx.clip();
  s.assets.sandstone(ctx, P.left, P.tip, P.right - P.left, P.ground - P.tip);
  polygon(
    ctx,
    [
      [P.center, P.tip],
      [P.center + 360, P.ground],
      [P.right, P.ground],
    ],
    '#5b493d55',
  );
  ctx.globalAlpha = s.interiorOpacity;
  ctx.fillStyle = '#343932';
  ctx.fillRect(P.left, P.tip, P.right - P.left, P.ground - P.tip);
  for (let y = P.tip + 55; y < P.ground; y += 48) {
    ctx.strokeStyle = '#dfb76e12';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(P.left, y);
    ctx.lineTo(P.right, y);
    ctx.stroke();
    for (let x = leftWall(y) + 35; x < rightWall(y); x += 96) {
      ctx.beginPath();
      ctx.moveTo(x + (y % 96 ? 48 : 0), y);
      ctx.lineTo(x + (y % 96 ? 48 : 0), y + 48);
      ctx.stroke();
    }
  }
  for (const r of s.solids) {
    if (
      r.id ||
      r.y === E.gate.y - s.entrance.progress * (E.gate.h + 18) ||
      r === E.roof ||
      r.y === WORLD.ground
    )
      continue;
    s.assets.sandstone(ctx, r.x, r.y, r.w, r.h, true);
  }
  for (const stair of STAIRS) drawStairs(ctx, s, stair);
  ctx.restore();
  // The base is continuous sandstone, buried naturally in Sahara sand.
  s.assets.sandstone(ctx, P.left, WORLD.ground, P.right - P.left, 22, true);
  ctx.strokeStyle = '#d5b77d';
  ctx.lineWidth = P.wall * 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(leftWall(2470), 2470);
  ctx.lineTo(P.center, P.tip);
  ctx.lineTo(P.right, P.ground);
  ctx.stroke();
  s.assets.sandstone(ctx, E.roof.x, E.roof.y, E.roof.w, E.roof.h, true);
  const gate = { ...E.gate, y: E.gate.y - s.entrance.progress * (E.gate.h + 18) };
  s.assets.sandstone(ctx, gate.x, gate.y, gate.w, gate.h);
  s.assets.glyph(ctx, gate.x + gate.w / 2, gate.y + 48, 'eye', '#e3c88a', 36);
  // Placeholder controls are replaced with the mechanical presentation in the next pass.
  for (const [id, r] of [E.lever, E.wheel].entries()) {
    ctx.fillStyle = s.entrance.activePlayers[id] ? '#83d8c6' : '#987d4b';
    ctx.fillRect(r.x, r.y + 15, r.w, r.h - 15);
    s.assets.glyph(ctx, r.x + r.w / 2, r.y + 30, id ? 'sun' : 'ankh');
  }
  ctx.fillStyle = '#e3c28e';
  ctx.fillRect(-100, WORLD.ground + 22, WORLD.width + 200, 250);
  for (let i = 0; i < 100; i++) {
    ctx.fillStyle = i % 3 ? '#f0d7a344' : '#97795844';
    ctx.fillRect((i * 173) % 3000, WORLD.ground + 3 + ((i * 29) % 65), 2 + (i % 4), 1);
  }
  const t = s.motion?.matches ? 0 : s.time;
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = '#f9ddad44';
    const y = 2460 + ((i * 23) % 135);
    ctx.fillRect((i * 137 + t * 22) % 3000, y, 5, 1);
  }
}
