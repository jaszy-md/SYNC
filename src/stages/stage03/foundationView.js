import { drawEntrance } from './foundationEntranceView.js';
import { drawPowerStone } from './egyptEnergy.js';
import {
  WORLD,
  PYRAMID as P,
  STAIRS,
  FLOORS,
  ENTRANCE as E,
  leftWall,
  rightWall,
} from './foundationLayout.js';
import { polygon } from './egyptAssets.js';
export function drawSahara(ctx) {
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
function masonry(ctx, s, color, line) {
  const left = Math.floor((s.camera.x - 620) / 96) * 96,
    top = Math.floor((s.camera.y - 350) / 48) * 48;
  ctx.fillStyle = color;
  ctx.fillRect(left, top, 1440, 816);
  ctx.strokeStyle = line;
  ctx.lineWidth = 1;
  for (let y = top; y < top + 816; y += 48) {
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + 1440, y);
    ctx.stroke();
    for (let x = left - 48; x < left + 1488; x += 96) {
      const offset = (Math.floor(y / 48) % 2) * 48;
      ctx.beginPath();
      ctx.moveTo(x + offset, y);
      ctx.lineTo(x + offset, y + 48);
      ctx.stroke();
    }
  }
}
function drawInterior(ctx, s) {
  // Surrounding rock fills the view; the diagonal edges are inside walls, not a
  // miniature pyramid floating against the Sahara. Everything stays in world space.
  masonry(ctx, s, '#514b3b', '#77654944');
  ctx.save();
  triangle(ctx);
  ctx.clip();
  masonry(ctx, s, '#29332f', '#b99b6230');
  // Sparse, fixed world-space architecture; all future puzzle rooms remain empty.
  for (const floor of FLOORS.filter((r) => !r.surfaceY && r.w > 180)) {
    const xs =
      floor.y === WORLD.ground
        ? [1450, 2430]
        : [floor.x + 70, ...(floor.w > 700 ? [floor.x + floor.w - 80] : [])];
    for (const x of xs) {
      const y = floor.y;
      s.assets.sandstone(ctx, x - 14, y - 185, 28, 185);
      s.assets.sandstone(ctx, x - 24, y - 185, 48, 15, true);
      s.assets.sandstone(ctx, x - 21, y - 15, 42, 15, true);
      ctx.fillStyle = '#477373';
      ctx.fillRect(x - 19, y - 168, 38, 7);
      ctx.fillRect(x - 18, y - 25, 36, 6);
      s.assets.glyph(ctx, x, y - 125, 'ankh', '#c6ab70', 17);
      s.assets.torch(ctx, x + 50, y - 105, s.motion?.matches ? 0 : s.time + x);
    }
    if (floor.y !== WORLD.ground && floor.w > 450) {
      const x = floor.x + floor.w * 0.5;
      ctx.fillStyle = '#182a2e66';
      ctx.fillRect(x - 85, floor.y - 176, 170, 95);
      for (let i = 0; i < 5; i++)
        s.assets.glyph(
          ctx,
          x - 60 + i * 30,
          floor.y - 130,
          ['eye', 'wave', 'sun', 'ankh', 'scarab'][i],
          '#9c915f',
          19,
        );
    }
  }
  for (let i = 0; i < 60; i++) {
    const y = 1450 + ((i * 137) % 1100),
      x = leftWall(y) + 65 + ((i * 173) % Math.max(1, rightWall(y) - leftWall(y) - 130));
    ctx.fillStyle = '#e2d29b33';
    ctx.fillRect(x, y, 1, 1);
  }
  for (const r of FLOORS) {
    if (r.y !== WORLD.ground) s.assets.sandstone(ctx, r.x, r.y, r.w, r.h, true);
  }
  for (const stair of STAIRS) drawStairs(ctx, s, stair);

  s.assets.sandstone(
    ctx,
    P.left,
    WORLD.ground,
    P.right - P.left,
    WORLD.height - WORLD.ground,
    true,
  );
  ctx.restore();
  ctx.lineWidth = P.wall * 2;
  ctx.strokeStyle = '#a99162';
  ctx.beginPath();
  ctx.moveTo(P.left, P.ground);
  ctx.lineTo(P.center, P.tip);
  ctx.lineTo(P.right, P.ground);
  ctx.stroke();
  // The door is now behind the players, in the dark entry corridor.
  ctx.fillStyle = '#091719';
  ctx.fillRect(E.gate.x + 10, E.gate.y + 10, 100, E.gate.h - 10);
  for (const x of [E.gate.x, E.gate.x + 104]) s.assets.sandstone(ctx, x, E.gate.y, 12, E.gate.h);
  s.assets.sandstone(ctx, E.gate.x - 6, E.gate.y - 10, 134, 18, true);
}
function drawExterior(ctx, s) {
  drawSahara(ctx);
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
  ctx.restore();
  drawPowerStone(ctx, s);
  s.assets.sandstone(ctx, P.left, WORLD.ground, P.right - P.left, 22, true);
  ctx.strokeStyle = '#d5b77d';
  ctx.lineWidth = P.wall * 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(leftWall(2470), 2470);
  ctx.lineTo(P.center, P.tip);
  ctx.lineTo(P.right, P.ground);
  ctx.stroke();
  drawEntrance(ctx, s);
  ctx.fillStyle = '#e3c28e';
  ctx.fillRect(-100, WORLD.ground + 22, WORLD.width + 200, 250);
  for (let i = 0; i < 100; i++) {
    ctx.fillStyle = i % 3 ? '#f0d7a344' : '#97795844';
    ctx.fillRect((i * 173) % WORLD.width, WORLD.ground + 3 + ((i * 29) % 65), 2 + (i % 4), 1);
  }
  const t = s.motion?.matches ? 0 : s.time;
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = '#f9ddad44';
    ctx.fillRect((i * 137 + t * 22) % WORLD.width, 2460 + ((i * 23) % 135), 5, 1);
  }
}
export function drawFoundation(ctx, s) {
  if (s.scene === 'interior') drawInterior(ctx, s);
  else drawExterior(ctx, s);
}
