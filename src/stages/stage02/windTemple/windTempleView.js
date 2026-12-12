import { drawTaskBanner, taskLabel } from '../../../ui/components/taskBanner.js';
import { drawEnergyPortal } from '../../../ui/portalEffect.js';
import { drawPortalGate } from '../../stage01/powerNetworkView.js';
import { WIND_TEMPLE } from '../stage02Layout.js';
import { drawAsset } from '../gate/gateAssets.js';
import { runeStone, stone } from '../gate/gateView.js';
import { AGILITY } from '../powers/ancientEnergy.js';
import { BURST_TIME } from './windTemple.js';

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

// Carved symbols shared by the valve and each vent mask, so the pairing reads at a glance.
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

// The wind source: the old facility extraction shaft. Clogged with roots and mud until the
// unclog task; afterwards its heavy valve wheel points at the mask that blows.
function drawShaft(ctx, temple, time, reduced) {
  const { shaft, valve, vents } = WIND_TEMPLE;
  ctx.save();
  ctx.fillStyle = METAL_DARK;
  ctx.fillRect(shaft.x, shaft.y + 6, shaft.w, shaft.h - 6);
  ctx.fillStyle = METAL;
  ctx.fillRect(shaft.x - 2, shaft.y + 2, shaft.w + 4, 7);
  ctx.fillRect(shaft.x, shaft.y + 9, 5, shaft.h - 9);
  ctx.fillRect(shaft.x + shaft.w - 5, shaft.y + 9, 5, shaft.h - 9);
  ctx.fillStyle = METAL_LIGHT;
  ctx.fillRect(shaft.x - 2, shaft.y + 2, shaft.w + 4, 1);
  // Grate.
  const gx = shaft.x + 8,
    gy = shaft.y + 13,
    gw = shaft.w - 16,
    gh = shaft.h - 17;
  ctx.fillStyle = '#0b1416';
  ctx.fillRect(gx, gy, gw, gh);
  ctx.fillStyle = METAL;
  for (let x = gx + 3; x < gx + gw; x += 6) ctx.fillRect(x, gy, 2, gh);
  if (!temple.unclogged) {
    // Roots, leaves and mud stuck in the grate.
    ctx.fillStyle = '#5a4128';
    ctx.fillRect(gx, gy + gh - 7, gw, 7);
    ctx.strokeStyle = '#6b4f2e';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + 4 + i * 7, gy + gh - 4);
      ctx.quadraticCurveTo(gx + 2 + i * 8, gy + 4, gx + 8 + i * 6, gy - 6 - (i % 2) * 5);
      ctx.stroke();
    }
    moss(ctx, gx, gy + 2, gw, 33, 6);
  } else if (!reduced) {
    ctx.fillStyle = '#e9fff480';
    for (let i = 0; i < 4; i++) {
      const k = (time * 1.4 + i * 0.25) % 1;
      ctx.fillRect(gx + 3 + i * 7, gy + gh - k * gh, 2, 4);
    }
  }
  moss(ctx, shaft.x - 2, shaft.y + 2, shaft.w + 4, 37, 8);
  // Distributor valve wheel: the pointer shows the active symbol.
  const v = temple.valve;
  const eased = v.t * v.t * (3 - 2 * v.t);
  const step = (Math.PI * 2) / 3;
  const angle = (v.from + ((v.index - v.from + 3) % 3) * eased) * step - Math.PI / 2;
  ctx.fillStyle = METAL;
  ctx.fillRect(valve.x - 2, valve.y, 4, shaft.y + 4 - valve.y);
  ctx.save();
  ctx.translate(valve.x, valve.y);
  ctx.rotate(angle);
  ctx.strokeStyle = '#b8862f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, valve.r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.rotate(step);
    ctx.fillStyle = '#8f6a2a';
    ctx.fillRect(0, -1.5, valve.r, 3);
  }
  ctx.restore();
  const lit = temple.activeVent !== null;
  const px = valve.x + Math.cos(angle) * (valve.r + 9);
  const py = valve.y + Math.sin(angle) * (valve.r + 9);
  if (temple.unclogged) symbol(ctx, vents[v.index].symbol, px, py, 4, lit);
  // Breakthrough: dust and leaves burst out of the shaft.
  if (temple.burstAt !== null && !reduced) {
    const t = (time - temple.burstAt) / BURST_TIME;
    if (t >= 0 && t < 1) {
      for (let i = 0; i < 26; i++) {
        const a = -Math.PI / 2 + (hash(i) - 0.5) * 2.2;
        const d = t * (50 + hash(i * 3) * 120);
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = i % 3 ? '#b9a27a' : MOSS[i % 3];
        ctx.fillRect(shaft.x + shaft.w / 2 + Math.cos(a) * d, shaft.y + Math.sin(a) * d, 4, 3);
      }
    }
  }
  ctx.restore();
}

function drawFeed(ctx) {
  const { feed } = WIND_TEMPLE;
  ctx.save();
  ctx.lineJoin = 'round';
  for (const [width, color] of [
    [24, '#2a1d14'],
    [18, '#7a4b2a'],
    [4, '#9a6a3e'],
  ]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    feed.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
  for (let x = 40; x < feed[1][0]; x += 90) {
    ctx.fillStyle = METAL;
    ctx.fillRect(x, feed[0][1] - 13, 7, 26);
    ctx.fillStyle = MOSS[x % 3];
    ctx.fillRect(x - 3, feed[0][1] - 14, 10, 3);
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

// Overgrown ducts carry the air from the shaft to each mask; the selected one flows.
function drawDuct(ctx, points, index, active, time, reduced) {
  ctx.save();
  ctx.lineJoin = 'round';
  for (const [width, color] of [
    [17, METAL_DARK],
    [12, METAL],
    [3, METAL_LIGHT],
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
    ctx.fillRect(x - 10, y - 10, 20, 20);
    ctx.fillStyle = MOSS[(i + index) % 3];
    ctx.fillRect(x - 10, y - 11, 12, 4);
  }
  if (active) {
    ctx.fillStyle = GLOW;
    ctx.shadowColor = '#58d8ff';
    ctx.shadowBlur = 6;
    for (let i = 0; i < 9; i++) {
      const [x, y] = pathPoint(points, ((reduced ? 0 : time * 0.45) + i / 9) % 1);
      ctx.fillRect(x - 2.5, y - 2.5, 5, 5);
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
  const { ledgeA, ledgeB, ledge, pillar, beam, vents, rune, ducts } = WIND_TEMPLE;
  const active = temple.activeVent;
  ctx.save();
  drawFeed(ctx);
  ducts.forEach((points, i) => drawDuct(ctx, points, i, active === i, time, reduced));
  stone(ctx, pillar, 15, { tone: -6 });
  moss(ctx, pillar.x, pillar.y + 40, pillar.w, 17, 8);
  const burst = temple.burstAt !== null && time - temple.burstAt < BURST_TIME;
  vents.forEach((vent, i) => {
    drawMask(ctx, vent, active === i || burst, time);
    if (active === i) drawCurrent(ctx, vent, time, reduced);
  });
  drawLedge(ctx, ledgeA, 11);
  drawLedge(ctx, ledgeB, 12);
  drawLedge(ctx, ledge, 13);
  drawLedge(ctx, beam, 14);
  drawLier(ctx, temple);
  drawExit(ctx, temple, time, reduced);
  drawShaft(ctx, temple, time, reduced);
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
