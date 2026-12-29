import { polygon } from '../egyptAssets.js';
import { CROWN, outerHalfWidth } from '../foundationLayout.js';
import { PYRAMID_DIM } from '../pyramidPalette.js';
import { drawPyramidSky } from '../pyramidSky.js';
import { drawCapstone, drawPyramidEdges } from '../pyramidTip.js';
import { DROP, FINALE, GEM_ORDER, PLAIN } from './summit.js';
import { SUMMIT as U, TERRACE as T } from './tombLayout.js';

const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => t * t * (3 - 2 * t);
const MIDDLE = U.altar.x + U.altar.w / 2;
const APEX = U.floor - 158;
const SOCKETS = {
  blue: { x: MIDDLE - 27, y: U.floor - 74, color: '#64d8ff' },
  green: { x: MIDDLE + 27, y: U.floor - 74, color: '#74e99e' },
  gold: { x: MIDDLE, y: U.floor - 114, color: '#efcb6c' },
};
function diamond(ctx, x, y, r, color) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  polygon(
    ctx,
    [
      [x, y - r * 1.25],
      [x + r, y],
      [x, y + r * 1.25],
      [x - r, y],
    ],
    color,
    '#fff9',
  );
  ctx.restore();
}
function drawStars(ctx, time, still, area) {
  for (let i = 0; i < 70; i++) {
    const x = area.x + ((i * 173) % area.w),
      y = area.y + ((i * 97) % area.h),
      twinkle = still ? 0.6 : 0.45 + Math.sin(time * 1.7 + i * 2) * 0.35;
    ctx.fillStyle = `rgba(255, 246, 220, ${twinkle * (1 - (y - area.y) / area.h)})`;
    ctx.fillRect(x, y, i % 7 ? 2 : 3, i % 7 ? 2 : 3);
  }
}
function drawAltar(ctx, s) {
  const { finale } = s.tomb,
    y = U.floor,
    charge = finale?.all ? clamp((finale.t - FINALE.fly) / (FINALE.beam - FINALE.fly)) : 0;
  s.assets.sandstone(ctx, MIDDLE - 78, y - 12, 156, 12, true);
  s.assets.sandstone(ctx, MIDDLE - 64, y - 34, 128, 22, true);
  ctx.fillStyle = '#a4492f';
  ctx.fillRect(MIDDLE - 64, y - 20, 128, 4);
  ctx.save();
  if (charge) {
    ctx.shadowColor = '#ffe08a';
    ctx.shadowBlur = 50 * charge;
  }
  ctx.lineWidth = 2;
  polygon(
    ctx,
    [
      [MIDDLE, APEX],
      [MIDDLE + 60, y - 34],
      [MIDDLE - 60, y - 34],
    ],
    '#d9ad4a',
    '#6d4c1b',
  );
  ctx.restore();
  polygon(
    ctx,
    [
      [MIDDLE, APEX],
      [MIDDLE + 60, y - 34],
      [MIDDLE + 14, y - 34],
    ],
    '#a87a2caa',
  );
  polygon(
    ctx,
    [
      [MIDDLE, APEX],
      [MIDDLE - 10, APEX + 21],
      [MIDDLE + 10, APEX + 21],
    ],
    '#fff0b8',
  );
  s.assets.glyph(ctx, MIDDLE, y - 48, 'eye', '#6d4c1b', 24);
  for (const color of GEM_ORDER) {
    const { x, y: top } = SOCKETS[color];
    polygon(
      ctx,
      [
        [x, top - 15],
        [x + 12, top],
        [x, top + 15],
        [x - 12, top],
      ],
      '#2b1c10',
      '#6d4c1b',
    );
  }
  finale?.gems.forEach((color, i) => {
    const t = s.tomb.summit.flight(i);
    if (t === 0) return;
    const from = s.players[i % 2],
      to = SOCKETS[color],
      k = ease(t),
      sx = from.x + from.w / 2,
      sy = from.y + 10;
    diamond(
      ctx,
      sx + (to.x - sx) * k,
      sy + (to.y - sy) * k - Math.sin(k * Math.PI) * 70,
      t < 1 ? 11 : 9,
      to.color,
    );
  });
}
function beamColumn(ctx, x, bottom, top, width, time) {
  // Narrow at the point it comes from, then opening up.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 3, bottom);
  ctx.quadraticCurveTo(x - width * 0.5, bottom - 50, x - width * 1.4, bottom - 190);
  ctx.lineTo(x - width * 1.4, top);
  ctx.lineTo(x + width * 1.4, top);
  ctx.lineTo(x + width * 1.4, bottom - 190);
  ctx.quadraticCurveTo(x + width * 0.5, bottom - 50, x + 3, bottom);
  ctx.clip();
  for (const [scale, alpha, color] of [
    [2.6, 0.18, '#7fe9ff'],
    [1.6, 0.35, '#ffd766'],
    [1, 0.75, '#ffeeb0'],
    [0.42, 1, '#ffffff'],
  ]) {
    const w = width * scale * (1 + Math.sin(time * 38 + scale * 9) * 0.06),
      side = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    side.addColorStop(0, color + '00');
    side.addColorStop(0.5, color);
    side.addColorStop(1, color + '00');
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = side;
    ctx.fillRect(x - w / 2, top, w, bottom - top);
    ctx.restore();
  }
  ctx.restore();
}
// The ledge at the top. The real tip stands behind it: the same stones and the same slope as
// the rest of the pyramid, so the outline never breaks.
export function drawSummit(ctx, s) {
  const { tomb } = s,
    top = s.camera.y - 330,
    bottom = s.camera.y + 330;
  if (!tomb?.active) return;
  const left = s.camera.x - 600,
    tip = { x: MIDDLE, y: CROWN.tip },
    { finale } = tomb,
    charge = finale?.all ? clamp((finale.t - FINALE.fly) / (FINALE.beam - FINALE.fly)) : 0;
  // The other rooms are darkened as a whole; on the way up that moves to the stone alone, so
  // it always matches the pyramid around the game window.
  if ((tomb.passage?.area ?? tomb.area) === 'summit') {
    ctx.save();
    ctx.globalAlpha = 1 - tomb.dim;
    polygon(
      ctx,
      [
        [tip.x, tip.y],
        [tip.x + outerHalfWidth(bottom), bottom],
        [tip.x - outerHalfWidth(bottom), bottom],
      ],
      PYRAMID_DIM,
    );
    ctx.restore();
  }
  if (outerHalfWidth(top) < 600)
    drawPyramidEdges(ctx, tip, bottom + 20, 1 / (s.viewport?.scale || 1));
  if (top > U.floor) return;
  ctx.save();
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top - 20, 1200, U.floor - top + 20);
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(tip.x + outerHalfWidth(U.floor), U.floor);
  ctx.lineTo(tip.x - outerHalfWidth(U.floor), U.floor);
  ctx.closePath();
  ctx.clip('evenodd');
  drawStars(ctx, s.time, s.motion?.matches, { x: left, y: U.camera - 330, w: 1200, h: 380 });
  ctx.restore();
  drawCapstone(ctx, tip, 1, charge);
  // One lighter course to stand on, cut along the same slope.
  const x = MIDDLE - U.width / 2,
    foot = U.floor + 24;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(tip.x - outerHalfWidth(U.floor), U.floor);
  ctx.lineTo(tip.x + outerHalfWidth(U.floor), U.floor);
  ctx.lineTo(tip.x + outerHalfWidth(foot), foot);
  ctx.lineTo(tip.x - outerHalfWidth(foot), foot);
  ctx.clip();
  s.assets.sandstone(ctx, x - 20, U.floor, U.width + 40, 24, true);
  ctx.fillStyle = '#f0d08a';
  ctx.fillRect(x - 20, U.floor, U.width + 40, 3);
  ctx.restore();
  // Stairwell the players came from.
  ctx.fillStyle = '#14110d';
  ctx.fillRect(U.hatch.x + 6, U.floor - 5, U.hatch.w - 12, 8);
  for (const px of [x + 14, x + U.width - 14]) {
    s.assets.sandstone(ctx, px - 11, U.floor - 46, 22, 46, true);
    s.assets.torch(ctx, px, U.floor - 58, s.motion?.matches ? 0 : s.time);
  }
  const beam = finale?.all ? clamp((finale.t - FINALE.beam) / 0.5) : 0;
  // The light climbs from the altar through the joints to the point, and out.
  if (charge) {
    const reach = APEX + (tip.y - APEX) * charge,
      line = ctx.createLinearGradient(0, reach, 0, U.floor);
    line.addColorStop(0, '#fff3c0');
    line.addColorStop(1, '#ffd76600');
    ctx.fillStyle = line;
    ctx.fillRect(MIDDLE - 3, reach, 6, U.floor - reach);
    ctx.globalAlpha = charge * 0.3;
    // The wide glow stays inside the point.
    const glow = Math.max(reach, tip.y + 16 / CROWN.slope);
    ctx.fillRect(MIDDLE - 16, glow, 32, U.floor - glow);
    ctx.globalAlpha = 1;
  }
  if (beam) beamColumn(ctx, tip.x, tip.y + 4, top - 20, 90 * beam, s.time);
  if (finale && !finale.all) drawBreak(ctx, finale.t);
  // Once it falls, the altar belongs to the room below it.
  if (!tomb.summit.fallen) drawAltar(ctx, s);
  else drawFallingAltar(ctx, s);
  ctx.restore();
}
const HOLE = 112;
// First cracks run through the floor, then the middle of it is gone.
function drawBreak(ctx, t) {
  if (t < PLAIN.crack) return;
  if (t >= PLAIN.fall) {
    ctx.fillStyle = '#0d0a07';
    ctx.beginPath();
    ctx.moveTo(MIDDLE - HOLE, U.floor - 1);
    for (let i = 0; i <= 8; i++)
      ctx.lineTo(MIDDLE - HOLE + 14 + i * 24.5, U.floor + 25 + (i % 2) * 16);
    ctx.lineTo(MIDDLE + HOLE, U.floor - 1);
    ctx.fill();
    return;
  }
  const grow = clamp((t - PLAIN.crack) / (PLAIN.fall - PLAIN.crack));
  ctx.strokeStyle = '#1b120a';
  ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(MIDDLE + side * 20, U.floor + 2);
    for (let i = 1; i <= 5; i++)
      ctx.lineTo(MIDDLE + side * (20 + i * 18 * grow), U.floor + (i % 2 ? 14 : 3));
    ctx.stroke();
  }
}
// The altar with the floor under it, on its way down.
export function drawFallingAltar(ctx, s) {
  const { summit, droppedAt } = s.tomb,
    fallen = summit.fallen;
  if (fallen) {
    ctx.save();
    ctx.translate(0, fallen);
    drawAltar(ctx, s);
    for (let i = 0; i < 9; i++) {
      const lag = ((i * 37) % 60) * Math.min(1, fallen / 200);
      s.assets.sandstone(
        ctx,
        MIDDLE - 108 + i * 24,
        U.floor - lag + (i % 3) * 9,
        20,
        12 + (i % 3) * 4,
        true,
      );
    }
    ctx.restore();
    return;
  }
  if (droppedAt === null) return;
  // What is left of altar and statue lies on both sides of the door.
  for (const [dx, w, h] of [
    [-104, 34, 20],
    [-82, 24, 12],
    [-122, 20, 10],
    [66, 30, 16],
    [90, 38, 24],
    [124, 18, 10],
  ])
    s.assets.sandstone(ctx, MIDDLE + dx, T.floor - h, w, h, true);
  const age = s.time - droppedAt;
  if (age > 1.6 || s.motion?.matches) return;
  const spread = 1 - (1 - age / 1.6) ** 3;
  for (let i = 0; i < 34; i++) {
    const side = i % 2 ? 1 : -1,
      r = 10 + (i % 5) * 7 + spread * 16;
    ctx.fillStyle = `rgba(214, 186, 135, ${(1 - age / 1.6) * 0.42})`;
    ctx.beginPath();
    ctx.arc(
      MIDDLE + side * (20 + ((i * 41) % 190) * spread),
      T.floor - 12 - ((i * 29) % 90) * spread,
      r,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}
// Moonlight through the hole they came down by.
export function drawShaft(ctx, s) {
  const { summit, droppedAt } = s.tomb;
  if (droppedAt === null && !summit.fallen) return;
  const top = U.floor + DROP - 540;
  const light = ctx.createLinearGradient(0, top, 0, T.floor);
  light.addColorStop(0, '#dff0ff00');
  light.addColorStop(0.3, '#dff0ff5c');
  light.addColorStop(1, '#dff0ff00');
  polygon(
    ctx,
    [
      [MIDDLE - 70, top],
      [MIDDLE + 70, top],
      [MIDDLE + 150, T.floor],
      [MIDDLE - 150, T.floor],
    ],
    light,
  );
}

// Everything below is drawn over the screen, in its own 1200 x 660 pixels.
export const FAR_TIP = { x: 600, y: 268 };
// `side` is the extra room to fill on both sides of a very wide page.
export function drawFarPyramid(ctx, t, time, side = 0) {
  const tip = FAR_TIP,
    ground = 560,
    half = (ground - tip.y) * CROWN.slope * 2,
    left = -side,
    width = 1200 + side * 2;
  drawPyramidSky(ctx, { x: left, y: 0, w: width, h: 660 });
  drawStars(ctx, time, false, { x: left, y: 0, w: width, h: 420 });
  ctx.fillStyle = '#a5835e';
  ctx.beginPath();
  ctx.moveTo(left, 560);
  for (let x = left; x < 1240 + side; x += 40) ctx.lineTo(x, 528 + Math.sin(x * 0.008) * 16);
  ctx.lineTo(1200 + side, 660);
  ctx.lineTo(left, 660);
  ctx.fill();
  const glow = ctx.createRadialGradient(tip.x, tip.y, 10, tip.x, tip.y, 420);
  glow.addColorStop(0, '#fff0b8cc');
  glow.addColorStop(1, '#ffd76600');
  ctx.fillStyle = glow;
  ctx.fillRect(left, 0, width, 660);
  polygon(
    ctx,
    [
      [tip.x, tip.y],
      [tip.x + half, ground],
      [tip.x - half, ground],
    ],
    '#b48f58',
  );
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(tip.x + half, ground);
  ctx.lineTo(tip.x - half, ground);
  ctx.clip();
  ctx.strokeStyle = '#6d542f88';
  ctx.lineWidth = 1;
  for (let row = 0, y = tip.y; y < ground; row++, y += 17) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1200, y);
    for (let x = (row % 2) * 19; x < 1200; x += 38) {
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 17);
    }
    ctx.stroke();
  }
  polygon(
    ctx,
    [
      [tip.x, tip.y],
      [tip.x + half, ground],
      [tip.x + half * 0.2, ground],
    ],
    '#3a2a1a66',
  );
  // Light runs down through the joints.
  const run = tip.y + clamp(t / 1.6) * (ground - tip.y),
    light = ctx.createLinearGradient(0, tip.y, 0, run);
  light.addColorStop(0, '#fff3c0cc');
  light.addColorStop(1, '#ffe08a00');
  ctx.fillStyle = light;
  ctx.fillRect(0, tip.y, 1200, run - tip.y);
  ctx.restore();
  ctx.fillStyle = '#d9b783';
  ctx.fillRect(left, ground, width, 100);
  beamColumn(ctx, tip.x, tip.y + 2, -20, 54, time);
  for (let i = 0; i < 3; i++) {
    const age = (t * 0.9 + i / 3) % 1;
    ctx.strokeStyle = `rgba(255, 236, 170, ${(1 - age) * 0.7})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(tip.x, tip.y - 40, 40 + age * 560, 10 + age * 120, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Loose sand jumps up from the shaking ground.
  for (let i = 0; i < Math.round(width / 20); i++) {
    const hop = Math.abs(Math.sin(time * (5 + (i % 5)) + i));
    ctx.fillStyle = i % 2 ? '#f0d7a3' : '#97795a';
    ctx.fillRect(left + ((i * 191) % width), 585 + ((i * 31) % 60) - hop * 26, 4, 4);
  }
}
export function drawFinale(ctx, s) {
  const { finale } = s.tomb;
  if (!finale?.all || finale.t < FINALE.wide) return;
  drawFarPyramid(ctx, finale.t - FINALE.wide, s.motion?.matches ? 0 : s.time);
}
