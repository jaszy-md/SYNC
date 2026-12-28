import { drawAnubisWorld } from './scalesOfAnubis.js';
import { drawPyramidSky } from './pyramidSky.js';
import { drawSummit } from './tomb/summitView.js';
import { drawTomb } from './tomb/tombView.js';
import { drawDoorFrame, drawDoorway } from './pyramidDoorway.js';
import { PYRAMID_STONE as STONE } from './pyramidPalette.js';
import { drawEntrance } from './foundationEntranceView.js';
import { drawPowerStone } from './egyptEnergy.js';
import {
  WORLD,
  PYRAMID as P,
  ENTRANCE as E,
  CROWN,
  outerHalfWidth,
  INTERIOR,
} from './foundationLayout.js';
import { polygon } from './egyptAssets.js';
import { drawBirds, drawCamel, duneY } from './desertLife.js';
export function drawSahara(ctx, time = 0) {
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
  drawBirds(ctx, time);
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
    for (let x = -900; x <= 3900; x += 80) points.push([x, duneY(x, layer)]);
    points.push([3900, 2800]);
    polygon(ctx, points, ['#c8a576', '#d7b783', '#e6c690'][layer]);
    if (layer === 0) drawCamel(ctx, time);
  }
}
function triangle(ctx) {
  ctx.beginPath();
  ctx.moveTo(P.left, P.ground);
  ctx.lineTo(P.center, P.tip);
  ctx.lineTo(P.right, P.ground);
  ctx.closePath();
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
  const top = s.camera.y - 330,
    bottom = s.camera.y + 330;
  const viewport = s.viewport ?? { top: 0, height: 660, scale: 1 };
  drawPyramidSky(
    ctx,
    { x: s.camera.x - 600, y: top, w: 1200, h: 660 },
    top - viewport.top / viewport.scale,
    top + (viewport.height - viewport.top) / viewport.scale,
  );
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(INTERIOR.center, CROWN.tip);
  ctx.lineTo(INTERIOR.center - outerHalfWidth(bottom), bottom);
  ctx.lineTo(INTERIOR.center + outerHalfWidth(bottom), bottom);
  ctx.closePath();
  ctx.clip();
  masonry(ctx, s, STONE.face, STONE.joints);
  for (const p of s.platforms) {
    ctx.fillStyle = '#0c191a55';
    ctx.fillRect(p.x + 5, p.y + p.h, p.w, 5);
    s.assets.sandstone(ctx, p.x, p.y, p.w, p.h, true);
    ctx.fillStyle = '#557d70';
    ctx.fillRect(p.x + 6, p.y + p.h - 5, p.w - 12, 3);
    ctx.fillStyle = '#efd79f';
    ctx.fillRect(p.x, p.y, p.w, 2);
  }
  s.assets.sandstone(
    ctx,
    P.left,
    WORLD.ground,
    P.right - P.left,
    WORLD.height - WORLD.ground,
    true,
  );
  drawDoorway(ctx, s, E.innerGate);
  // The header's lower part overlaps the opening, so the frame starts at its underside.
  const header = E.innerHeader,
    opening = header.y + header.h;
  drawDoorFrame(
    ctx,
    { ...E.innerGate, y: opening, h: E.innerGate.y + E.innerGate.h - opening },
    { jamb: 12, lintel: header.h, overhang: E.innerGate.x - header.x },
  );
  drawAnubisWorld(ctx, s);
  if (s.scales?.done) s.doorSpikes.draw(ctx);
  drawTomb(ctx, s);
  ctx.restore();
  drawSummit(ctx, s);
}
function drawExterior(ctx, s) {
  drawSahara(ctx, s.motion?.matches ? 0 : s.time);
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
  // The sun catches the edge over its full length, down to the sand.
  ctx.strokeStyle = '#e2c480aa';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(P.left, P.ground);
  ctx.lineTo(P.center, P.tip);
  ctx.stroke();
  ctx.restore();
  drawPowerStone(ctx, s);
  s.assets.sandstone(ctx, P.left, WORLD.ground, P.right - P.left, 22, true);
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
