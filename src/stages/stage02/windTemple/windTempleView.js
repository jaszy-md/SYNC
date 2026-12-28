import { drawTaskBanner, taskLabel } from '../../../ui/components/taskBanner.js';
import { drawEnergyPortal } from '../../../ui/portalEffect.js';
import { WIND_TEMPLE } from '../stage02Layout.js';
import { drawAsset } from '../../../shared/gate/gateAssets.js';
import { runeStone, stone } from '../../../shared/gate/gateView.js';
import { AGILITY } from '../../../shared/powers/ancientEnergy.js';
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

function polyline(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function pipeBody(ctx, points, seeThrough) {
  ctx.strokeStyle = METAL_DARK;
  ctx.lineWidth = 24;
  polyline(ctx, points);
  ctx.strokeStyle = seeThrough ? '#9fd3cf40' : METAL;
  ctx.lineWidth = 16;
  polyline(ctx, points);
  ctx.strokeStyle = seeThrough ? '#d9fff230' : METAL_LIGHT;
  ctx.lineWidth = 3;
  polyline(ctx, points);
}

// Open pipe end pointing up, just a riveted collar: no stone block around it.
function pipeEnd(ctx, x, y, lit, seed) {
  ctx.fillStyle = METAL;
  ctx.fillRect(x - 15, y, 30, 8);
  ctx.fillStyle = METAL_LIGHT;
  ctx.fillRect(x - 15, y, 30, 1);
  ctx.fillStyle = '#0b1416';
  ctx.fillRect(x - 10, y + 1, 20, 3);
  ctx.fillStyle = lit ? GLOW : DIM;
  ctx.fillRect(x - 13, y + 5, 2, 2);
  ctx.fillRect(x + 11, y + 5, 2, 2);
  moss(ctx, x - 15, y, 30, seed, 3);
}

// Two independent pipes. Left: out of the ground beside the rune, partly see-through so the
// clogs that hold the air back are visible. Right: straight out of the facility wall.
function drawPipes(ctx, temple, time, reduced) {
  const { pipe, wallPipe, mouth, clogSpots } = WIND_TEMPLE;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'butt';
  pipeBody(ctx, pipe, true);
  pipeBody(ctx, wallPipe, false);
  // Wall flange where the right pipe leaves the facility.
  const [wx, wy] = wallPipe[0];
  ctx.fillStyle = METAL_DARK;
  ctx.fillRect(wx - 6, wy - 18, 10, 36);
  ctx.fillStyle = METAL_LIGHT;
  for (const dy of [-13, 11]) ctx.fillRect(wx - 3, wy + dy, 3, 3);
  moss(ctx, wx - 8, wy - 18, 14, 53, 8);
  // Air from below tries to get up the pipe and stalls under the deepest clog.
  const stuck = temple.unclog.plugs.findLastIndex((plug) => !plug.cleared);
  const push = !temple.unclogged && stuck >= 0 && !reduced ? Math.max(0, Math.sin(time * 5)) : 0;
  if (!temple.unclogged && stuck >= 0) {
    const [cx, cy] = clogSpots[stuck];
    const floor = pipe[0][1];
    ctx.save();
    for (let i = 0; i < 9; i++) {
      const t = ((reduced ? 0.5 : time * 0.7) + i / 9) % 1;
      const y = floor - t * (floor - cy - 12);
      ctx.globalAlpha = 0.25 + 0.6 * t;
      ctx.fillStyle = GLOW;
      ctx.fillRect(cx - 5 + Math.sin(i * 2.1 + time * 4) * 3, y, 2, 6);
    }
    // Squashed air under the clog: a pulsing light that never gets through.
    ctx.globalAlpha = 0.3 + 0.4 * push;
    ctx.fillStyle = GLOW;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 14, 6 + push * 2, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Clogs seen through the pipe wall until the matching plug is cleaned out.
  temple.unclog.plugs.forEach((plug, i) => {
    if (plug.cleared) return;
    const [x0, y0] = clogSpots[i];
    const x = x0 + (i === stuck ? Math.sin(time * 40) * push * 1.2 : 0);
    const y = y0 - (i === stuck ? push * 2 : 0);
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
  pipeEnd(ctx, mouth.x + mouth.w / 2, mouth.y, temple.blows(0), 47);
  // Small Agility: a pulsing double arrow shows the way down into the pipe.
  if (
    temple.size.phase === 'small' &&
    !temple.unclogged &&
    !temple.entry &&
    !temple.unclog.visible
  ) {
    const pulse = reduced ? 0.8 : 0.5 + 0.5 * Math.sin(time * 6);
    const cx = mouth.x + mouth.w / 2;
    ctx.save();
    ctx.strokeStyle = `rgba(100, 228, 255, ${0.45 + 0.55 * pulse})`;
    ctx.shadowColor = '#64e4ff';
    ctx.shadowBlur = 6 * pulse;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const bob = reduced ? 0 : pulse * 4;
    for (const dy of [0, 9]) {
      const y = mouth.y - 52 + dy + bob;
      ctx.beginPath();
      ctx.moveTo(cx - 7, y);
      ctx.lineTo(cx, y + 6);
      ctx.lineTo(cx + 7, y);
      ctx.stroke();
    }
    ctx.restore();
  }
  const [ex, ey] = wallPipe[wallPipe.length - 1];
  pipeEnd(ctx, ex, ey - 4, true, 61);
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
  // Glows softly from the start; opening ramps it to full power with a burst ring.
  const IDLE_GLOW = 0.35;
  const opened = temple.portalOpenAt !== null ? time - temple.portalOpenAt : null;
  const activity = opened === null ? IDLE_GLOW : Math.min(1, IDLE_GLOW + Math.max(0, opened) * 1.3);
  drawEnergyPortal(ctx, { door: { x: portal.x, y: portal.y, scale }, time, activity, reduced });
  if (opened !== null && opened >= 0 && opened < 1) {
    const cx = portal.x + portal.w / 2;
    const cy = portal.y + portal.h / 2;
    ctx.save();
    ctx.strokeStyle = `rgba(158, 247, 236, ${1 - opened})`;
    ctx.shadowColor = '#58d8ff';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 4 * (1 - opened) + 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 20 + opened * 70, 28 + opened * 90, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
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
  const { ledgeB, ledge, beam, vents, rune, ducts } = WIND_TEMPLE;
  ctx.save();
  drawPipes(ctx, temple, time, reduced);
  vents.forEach((vent, i) => {
    if (!temple.blows(i)) return;
    drawFlow(ctx, ducts[i], time, reduced);
    drawCurrent(ctx, vent, time, reduced);
  });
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
  if (temple.portalOpenAt !== null && temple.doneAt === null)
    drawTaskBanner(
      ctx,
      { title: taskLabel(2), subtitle: 'COMPLETE!' },
      time - temple.portalOpenAt,
      width,
    );
  // Both players entered the portal: the transition to Stage 3 follows.
  if (temple.doneAt !== null)
    drawTaskBanner(ctx, { title: 'STAGE 02', subtitle: 'COMPLETE!' }, time - temple.doneAt, width);
}
