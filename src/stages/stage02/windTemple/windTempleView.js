import { drawTaskBanner, taskLabel } from '../../../ui/components/taskBanner.js';
import { drawEnergyPortal } from '../../../ui/portalEffect.js';
import { drawPortalGate } from '../../stage01/powerNetworkView.js';
import { WIND_TEMPLE } from '../stage02Layout.js';
import { drawAsset } from '../gate/gateAssets.js';
import { runeStone, stone } from '../gate/gateView.js';
import { AGILITY } from '../powers/ancientEnergy.js';
import { BURST_TIME, ENTRY } from './windTemple.js';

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

function polyline(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

// The air source: an exhaust hood in the facility wall on the right, and its wide pipe.
// The pipe is partly see-through, so the clogs that hold the air back are visible.
function drawHoodPipe(ctx, temple, time, reduced) {
  const { hood, pipe, valveStub, valve, mouth, clogSpots, vents, ducts } = WIND_TEMPLE;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'butt';
  for (const points of [valveStub, ducts[2], pipe]) {
    ctx.strokeStyle = METAL_DARK;
    ctx.lineWidth = 24;
    polyline(ctx, points);
    ctx.strokeStyle = '#9fd3cf40';
    ctx.lineWidth = 16;
    polyline(ctx, points);
    ctx.strokeStyle = '#d9fff230';
    ctx.lineWidth = 3;
    polyline(ctx, points);
  }
  // Riveted bands with moss along the pipe.
  pipe.slice(1, -1).forEach(([x, y], i) => {
    ctx.fillStyle = METAL;
    ctx.fillRect(x - 14, y - 14, 28, 28);
    ctx.fillStyle = METAL_LIGHT;
    ctx.fillRect(x - 14, y - 14, 28, 2);
    ctx.fillStyle = MOSS[i % 3];
    ctx.fillRect(x - 14, y - 16, 16, 4);
  });
  // Clogs seen through the pipe wall until the matching plug is cleaned out.
  temple.unclog.plugs.forEach((plug, i) => {
    if (plug.cleared) return;
    const [x, y] = clogSpots[i];
    ctx.fillStyle = '#5a4128';
    ctx.beginPath();
    ctx.ellipse(x, y, 9, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = MOSS[(i + 1) % 3];
    ctx.fillRect(x - 6, y - 5, 5, 4);
    ctx.fillRect(x + 1, y + 2, 5, 3);
    ctx.strokeStyle = '#7a5532';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 4);
    ctx.lineTo(x + 8, y - 6);
    ctx.stroke();
  });
  // Mouth just above the ground, pointing up.
  ctx.fillStyle = METAL;
  ctx.fillRect(mouth.x - 4, mouth.y, mouth.w + 8, 7);
  ctx.fillStyle = METAL_LIGHT;
  ctx.fillRect(mouth.x - 4, mouth.y, mouth.w + 8, 1);
  ctx.fillStyle = '#0b1416';
  ctx.fillRect(mouth.x, mouth.y + 1, mouth.w, 3);
  moss(ctx, mouth.x - 4, mouth.y, mouth.w + 8, 47, 3);
  // Exhaust hood in the facility wall.
  ctx.fillStyle = METAL_DARK;
  ctx.fillRect(hood.x - 4, hood.y - 4, hood.w + 8, hood.h + 8);
  ctx.fillStyle = METAL;
  ctx.beginPath();
  ctx.moveTo(hood.x, hood.y + hood.h);
  ctx.lineTo(hood.x + 10, hood.y);
  ctx.lineTo(hood.x + hood.w, hood.y);
  ctx.lineTo(hood.x + hood.w, hood.y + hood.h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0b1416';
  for (let k = 0; k < 4; k++) ctx.fillRect(hood.x + 16 + k * 9, hood.y + 8, 4, hood.h - 16);
  const lit = temple.unclogged;
  ctx.fillStyle = lit ? GLOW : DIM;
  ctx.fillRect(hood.x + hood.w - 10, hood.y + 4, 4, 4);
  moss(ctx, hood.x - 4, hood.y - 4, hood.w + 8, 53, 10);
  // Distributor valve wheel: Strength turns it, the pointer shows the active symbol.
  const v = temple.valve;
  const eased = v.t * v.t * (3 - 2 * v.t);
  const step = (Math.PI * 2) / 3;
  const angle = (v.from + ((v.index - v.from + 3) % 3) * eased) * step - Math.PI / 2;
  ctx.save();
  ctx.translate(valve.x, valve.y);
  ctx.rotate(angle);
  ctx.strokeStyle = '#b8862f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, valve.r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.rotate(step);
    ctx.fillStyle = '#8f6a2a';
    ctx.fillRect(0, -1.5, valve.r, 3);
  }
  ctx.restore();
  if (temple.unclogged) {
    const px = valve.x + Math.cos(angle) * (valve.r + 9);
    const py = valve.y + Math.sin(angle) * (valve.r + 9);
    symbol(ctx, vents[v.index].symbol, px, py, 4, temple.activeVent !== null);
  }
  // Breakthrough: dust and leaves burst out of the mouth.
  if (temple.burstAt !== null && !reduced) {
    const t = (time - temple.burstAt) / BURST_TIME;
    if (t >= 0 && t < 1) {
      for (let i = 0; i < 26; i++) {
        const a = -Math.PI / 2 + (hash(i) - 0.5) * 1.6;
        const d = t * (50 + hash(i * 3) * 150);
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = i % 3 ? '#b9a27a' : MOSS[i % 3];
        ctx.fillRect(mouth.x + mouth.w / 2 + Math.cos(a) * d, mouth.y + Math.sin(a) * d, 4, 3);
      }
    }
  }
  ctx.restore();
}

// Entry animation: Strength throws a rope; Agility hangs on it inside the riser.
export function drawEntryRope(ctx, temple, players) {
  const entry = temple.entry;
  if (!entry || entry.t < ENTRY.throw) return;
  const [agile, strong] = players;
  if (!agile || !strong) return;
  const { mouth } = WIND_TEMPLE;
  const hand = { x: strong.x + strong.w / 2, y: strong.y + 18 };
  const top = { x: mouth.x + mouth.w / 2, y: mouth.y };
  const k = Math.min(1, (entry.t - ENTRY.throw) / (ENTRY.hang - ENTRY.throw));
  ctx.save();
  ctx.strokeStyle = '#8a6a3e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(hand.x, hand.y);
  const end = { x: hand.x + (top.x - hand.x) * k, y: hand.y + (top.y - hand.y) * k };
  ctx.quadraticCurveTo(
    (hand.x + end.x) / 2,
    Math.min(hand.y, end.y) - 30 * (1 - k) - 8,
    end.x,
    end.y,
  );
  if (k >= 1) {
    const waist = { x: agile.x + agile.w / 2, y: agile.y + agile.h * 0.5 };
    ctx.lineTo(waist.x, waist.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(waist.x, waist.y, agile.w / 2 + 2, 2.5, 0, 0, Math.PI * 2);
  }
  ctx.stroke();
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

// Flowing air inside the see-through pipe toward the selected mask.
function drawFlow(ctx, points, time, reduced) {
  ctx.save();
  ctx.fillStyle = GLOW;
  ctx.shadowColor = '#58d8ff';
  ctx.shadowBlur = 6;
  for (let i = 0; i < 14; i++) {
    const [x, y] = pathPoint(points, ((reduced ? 0 : time * 0.45) + i / 14) % 1);
    ctx.fillRect(x - 2.5, y - 2.5, 5, 5);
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
  drawHoodPipe(ctx, temple, time, reduced);
  ducts.forEach((points, i) => {
    if (active === i) drawFlow(ctx, points, time, reduced);
  });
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
