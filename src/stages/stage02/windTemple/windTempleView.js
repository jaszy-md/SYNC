import { drawTaskBanner, taskLabel } from '../../../ui/components/taskBanner.js';
import { drawEnergyPortal } from '../../../ui/portalEffect.js';
import { drawPortalGate } from '../../stage01/powerNetworkView.js';
import { WIND_TEMPLE } from '../stage02Layout.js';
import { drawAsset } from '../gate/gateAssets.js';
import { runeStone, stone } from '../gate/gateView.js';
import { AGILITY } from '../powers/ancientEnergy.js';

// Stage 1 machine palette, overgrown: weathered metal, moss and creepers.
const METAL = '#425a62';
const METAL_DARK = '#182c34';
const METAL_LIGHT = '#aec4b6';
const GLOW = '#9ef7ec';
const DIM = '#455d64';
const MOSS = ['#4f7a3a', '#6f9a48', '#3b5d2e'];
const PORTAL_NATIVE = { w: 64, h: 90 };
const hash = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

function moss(ctx, x, y, w, seed, drip = 0) {
  for (let i = 0; i < Math.max(2, w / 7); i++) {
    const px = x + hash(seed + i) * w;
    ctx.fillStyle = MOSS[i % 3];
    ctx.fillRect(px, y - 1, 3 + hash(seed * 3 + i) * 5, 3);
    if (drip && i % 3 === 0) ctx.fillRect(px + 1, y + 2, 2, 3 + hash(seed + i * 7) * drip);
  }
}

// Carved symbols shared by each sluice and vent mask, so the pairing reads at a glance.
function symbol(ctx, kind, cx, cy, size, lit) {
  ctx.save();
  ctx.strokeStyle = lit ? GLOW : '#8c7f5f';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  if (lit) {
    ctx.shadowColor = '#58d8ff';
    ctx.shadowBlur = 10;
  }
  ctx.beginPath();
  if (kind === 'feather') {
    ctx.moveTo(cx - size, cy + size);
    ctx.quadraticCurveTo(cx - size * 0.2, cy - size * 0.2, cx + size, cy - size);
    for (let i = 0; i < 3; i++) {
      const t = 0.25 + i * 0.25;
      const px = cx - size + 2 * size * t;
      const py = cy + size - 2 * size * t;
      ctx.moveTo(px, py);
      ctx.lineTo(px - size * 0.15, py - size * 0.55);
    }
  } else if (kind === 'wave') {
    for (let row = -1; row <= 1; row += 2) {
      const y = cy + row * size * 0.4;
      ctx.moveTo(cx - size, y);
      ctx.quadraticCurveTo(cx - size / 3, y - size * 0.6, cx, y);
      ctx.quadraticCurveTo(cx + size / 3, y + size * 0.6, cx + size, y);
    }
  } else {
    ctx.arc(cx, cy, size * 0.45, 0, Math.PI * 2);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.moveTo(cx + Math.cos(a) * size * 0.65, cy + Math.sin(a) * size * 0.65);
      ctx.lineTo(cx + Math.cos(a) * size, cy + Math.sin(a) * size);
    }
  }
  ctx.stroke();
  ctx.restore();
}

// The wind source: an old Stage 1 style turbine on a post, always spinning.
function drawFan(ctx, time, reduced, active) {
  const { fan, sluices } = WIND_TEMPLE;
  ctx.save();
  ctx.fillStyle = METAL;
  ctx.fillRect(fan.x - 3, fan.y, 6, sluices[0].y - fan.y);
  ctx.fillStyle = METAL_DARK;
  ctx.beginPath();
  ctx.arc(fan.x, fan.y, fan.r + 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = METAL;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.save();
  ctx.translate(fan.x, fan.y);
  ctx.rotate(reduced ? 0.4 : time * 9);
  ctx.fillStyle = METAL_LIGHT;
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.ellipse(0, -fan.r * 0.5, 4, fan.r * 0.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = active === null ? DIM : GLOW;
  ctx.beginPath();
  ctx.arc(fan.x, fan.y, 4, 0, Math.PI * 2);
  ctx.fill();
  moss(ctx, fan.x - fan.r - 4, fan.y - fan.r - 2, 22, 61, 6);
  // Air from the turbine pours down into the one open intake.
  if (active !== null && !reduced) {
    const target = sluices[active];
    ctx.strokeStyle = '#e9fff4aa';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const k = (time * 1.6 + i * 0.2) % 1;
      const sx = fan.x + (target.x + target.w / 2 - fan.x) * k + (i - 2) * 3;
      const sy = fan.y + fan.r + (target.y - fan.y - fan.r) * k;
      ctx.globalAlpha = Math.sin(k * Math.PI);
      ctx.beginPath();
      ctx.moveTo(sx, sy - 5);
      ctx.lineTo(sx, sy + 3);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function pathPoint(points, k) {
  const lengths = points
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let left = k * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i]) {
      const t = left / lengths[i];
      const [ax, ay] = points[i];
      const [bx, by] = points[i + 1];
      return [ax + (bx - ax) * t, ay + (by - ay) * t];
    }
    left -= lengths[i];
  }
  return points.at(-1);
}

// Overgrown ducts carry the air from each sluice to its mask; the open one flows.
function drawDuct(ctx, points, index, active, time, reduced) {
  ctx.save();
  ctx.lineJoin = 'round';
  for (const [width, color] of [
    [9, METAL_DARK],
    [6, METAL],
  ]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    ctx.fillStyle = METAL_LIGHT;
    ctx.fillRect(x - 5, y - 5, 10, 10);
    ctx.fillStyle = MOSS[(i + index) % 3];
    ctx.fillRect(x - 5, y - 6, 7, 3);
  }
  if (active) {
    ctx.fillStyle = GLOW;
    ctx.shadowColor = '#58d8ff';
    ctx.shadowBlur = 6;
    for (let i = 0; i < 9; i++) {
      const [x, y] = pathPoint(points, ((reduced ? 0 : time * 0.45) + i / 9) % 1);
      ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
    }
  }
  ctx.restore();
}

// Weathered stone wind mask: rune eyes glow and the mouth breathes when its duct is open.
function drawMask(ctx, vent, lit, time) {
  const { outlet, symbol: kind } = vent;
  const cx = outlet.x + outlet.w / 2;
  const cy = outlet.y + outlet.h / 2;
  const r = Math.max(outlet.w, outlet.h) / 2 + 4;
  ctx.save();
  stone(ctx, { x: cx - r, y: cy - r, w: r * 2, h: r * 2 }, 70 + outlet.x, { tone: -4 });
  ctx.fillStyle = lit ? GLOW : DIM;
  if (lit) {
    ctx.shadowColor = '#58d8ff';
    ctx.shadowBlur = 8 + Math.sin(time * 6) * 3;
  }
  ctx.fillRect(cx - r * 0.5, cy - r * 0.35, 4, 3);
  ctx.fillRect(cx + r * 0.5 - 4, cy - r * 0.35, 4, 3);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0d1a18';
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.35, r * 0.35, lit ? r * 0.28 : r * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  moss(ctx, cx - r, cy - r, r * 2, outlet.x, 5);
  ctx.restore();
  symbol(ctx, kind, cx, cy - r - 9, 5, lit);
}

// Visible air: drifting streaks and leaves inside an active current.
function drawCurrent(ctx, { current, push }, time, reduced) {
  const { x, y, w, h } = current;
  ctx.save();
  const haze = ctx.createLinearGradient(0, y + h, 0, y);
  haze.addColorStop(0, '#d9fff200');
  haze.addColorStop(0.5, '#d9fff21c');
  haze.addColorStop(1, '#d9fff200');
  ctx.fillStyle = haze;
  ctx.fillRect(x, y, w, h);
  const t = reduced ? 0 : time;
  for (let i = 0; i < 14; i++) {
    const k = (t * 0.9 + i * 0.137) % 1;
    const lane = (i * 0.618) % 1;
    const px = push ? x + k * w : x + 4 + lane * (w - 8) + Math.sin(t * 3 + i) * 3;
    const py = push ? y + h - (lane * 0.6 + k * 0.4) * h : y + h - k * h;
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.8;
    ctx.fillStyle = i % 3 ? '#e9fff4' : '#7fae5a';
    if (i % 3) ctx.fillRect(px, py, push ? 7 : 2, push ? 2 : 7);
    else ctx.fillRect(px, py, 4, 3);
  }
  ctx.restore();
}

function drawLedge(ctx, rect, seed) {
  drawAsset(ctx, 'windLedge', rect, () => {
    stone(ctx, rect, seed);
    ctx.fillStyle = '#00000030';
    ctx.fillRect(rect.x + 4, rect.y + rect.h, rect.w - 8, 4);
    moss(ctx, rect.x, rect.y, rect.w, seed, 6);
  });
}

// A real winch: metal frame, spoked wheel and crank that turn with every metre of rope.
function drawLier(ctx, temple) {
  const { lier, rope } = WIND_TEMPLE;
  const turn = -temple.rope.length / 9;
  const hub = { x: lier.x + 13, y: lier.y + 20 };
  drawAsset(ctx, 'windLier', lier, () => {
    ctx.save();
    ctx.fillStyle = METAL;
    ctx.fillRect(lier.x + 3, lier.y + 8, 5, lier.h - 8);
    ctx.fillRect(lier.x + 18, lier.y + 8, 5, lier.h - 8);
    ctx.fillRect(rope.x - 3, rope.top - 4, hub.x - rope.x + 6, 5);
    ctx.fillStyle = METAL_LIGHT;
    ctx.fillRect(rope.x - 3, rope.top - 4, hub.x - rope.x + 6, 1);
    ctx.fillStyle = METAL_DARK;
    ctx.fillRect(rope.x - 4, rope.top - 2, 8, 6);
    ctx.translate(hub.x, hub.y);
    ctx.rotate(turn);
    ctx.strokeStyle = '#6b5236';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = METAL_LIGHT;
      ctx.fillRect(-11, -1, 22, 2);
    }
    // Crank handle on the rim.
    ctx.fillStyle = METAL;
    ctx.fillRect(-2, -2, 16, 4);
    ctx.fillStyle = '#d7b56d';
    ctx.fillRect(12, -4, 5, 8);
    ctx.restore();
    ctx.fillStyle = MOSS[0];
    ctx.fillRect(lier.x + 2, lier.y + lier.h - 4, 22, 3);
  });
  // A braided rope with a grip loop at the end.
  const { x } = rope;
  const end = temple.gripY;
  ctx.save();
  ctx.strokeStyle = '#8a6a3e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, rope.top);
  ctx.lineTo(x, end);
  ctx.stroke();
  ctx.strokeStyle = '#5c4426';
  ctx.lineWidth = 1;
  for (let y = rope.top + 2; y < end - 2; y += 5) {
    ctx.beginPath();
    ctx.moveTo(x - 1.5, y);
    ctx.lineTo(x + 1.5, y + 3);
    ctx.stroke();
  }
  ctx.strokeStyle = '#8a6a3e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, end + 4, 4, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// Stage 1 exit portal, overgrown. It stands there from the start: dormant until both arrive.
function drawExit(ctx, temple, time, reduced) {
  const { portal } = WIND_TEMPLE;
  const scale = portal.w / PORTAL_NATIVE.w;
  ctx.save();
  if (temple.portalOpenAt !== null) {
    const activity = Math.min(1, (time - temple.portalOpenAt) * 1.5 + 0.05);
    drawEnergyPortal(ctx, { door: { x: portal.x, y: portal.y, scale }, time, activity, reduced });
  } else {
    ctx.translate(portal.x, portal.y);
    ctx.scale(scale, scale);
    drawPortalGate(ctx, {
      door: { x: 0, y: 0, ...PORTAL_NATIVE, state: 'LOCKED' },
      phase: 'IDLE',
      time,
    });
  }
  ctx.restore();
  // Creepers over the arch.
  ctx.save();
  moss(ctx, portal.x, portal.y + 2, portal.w, 91, 10);
  ctx.strokeStyle = '#355432';
  ctx.lineWidth = 2;
  for (const side of [0, 1]) {
    const vx = portal.x + 4 + side * (portal.w - 8);
    ctx.beginPath();
    ctx.moveTo(vx, portal.y + 4);
    ctx.quadraticCurveTo(vx + (side ? -6 : 6), portal.y + 30, vx, portal.y + 48 - side * 10);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawWindTemple(ctx, temple, players, time, reduced) {
  const { ledgeA, ledgeB, ledge, pillar, beam, sluices, vents, rune, ducts } = WIND_TEMPLE;
  const active = temple.activeVent;
  ctx.save();
  ducts.forEach((points, i) => drawDuct(ctx, points, i, active === i, time, reduced));
  stone(ctx, pillar, 15, { tone: -6 });
  moss(ctx, pillar.x, pillar.y + 40, pillar.w, 17, 8);
  vents.forEach((vent, i) => {
    drawMask(ctx, vent, active === i, time);
    if (active === i) drawCurrent(ctx, vent, time, reduced);
  });
  drawLedge(ctx, ledgeA, 11);
  drawLedge(ctx, ledgeB, 12);
  drawLedge(ctx, ledge, 13);
  drawLedge(ctx, beam, 14);
  drawLier(ctx, temple);
  drawExit(ctx, temple, time, reduced);
  drawFan(ctx, time, reduced, active);
  sluices.forEach((sluice, i) => {
    ctx.fillStyle = METAL_DARK;
    ctx.fillRect(sluice.x, sluice.y, sluice.w, sluice.h);
    ctx.fillStyle = METAL_LIGHT;
    for (let k = 3; k < sluice.w - 2; k += 5) ctx.fillRect(sluice.x + k, sluice.y + 1, 2, 2);
    symbol(ctx, vents[i].symbol, sluice.x + sluice.w / 2, sluice.y - 12, 6, active === i);
  });
  for (const id of [0, 1]) {
    const rect = temple.stoneRect(id);
    drawAsset(ctx, 'windStone', rect, () => {
      stone(ctx, rect, 21 + id);
      moss(ctx, rect.x, rect.y, rect.w, 23 + id, 4);
    });
  }
  const agile = players[AGILITY];
  const near = agile ? Math.max(0, 1 - Math.abs(agile.x - rune.x) / 160) : 0;
  runeStone(ctx, rune, 'agility', temple.size.phase === 'small' ? 1 : near, 9);
  ctx.restore();
}

export function drawWindTempleBanners(ctx, temple, time, width) {
  if (temple.portalOpenAt !== null)
    drawTaskBanner(
      ctx,
      { title: taskLabel(2), subtitle: 'COMPLETE!' },
      time - temple.portalOpenAt,
      width,
    );
  // Stage 3 does not exist yet: entering the portal only shows where the journey goes next.
  if (temple.doneAt !== null)
    drawTaskBanner(ctx, { title: 'STAGE 03', subtitle: 'BINNENKORT' }, time - temple.doneAt, width);
}
