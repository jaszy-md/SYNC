import { drawTaskBanner, taskLabel } from '../../../ui/components/taskBanner.js';
import { WIND_TEMPLE } from '../stage02Layout.js';
import { drawAsset } from '../gate/gateAssets.js';
import { drawPortal, runeStone, stone } from '../gate/gateView.js';
import { AGILITY } from '../powers/ancientEnergy.js';

const CARVED = '#8c7f5f';
const LIT = '#e9fff4';

// Carved symbols shared by each sluice and its vent, so the pairing reads at a glance.
function symbol(ctx, kind, cx, cy, size, lit) {
  ctx.save();
  ctx.strokeStyle = lit ? LIT : CARVED;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  if (lit) {
    ctx.shadowColor = '#bfffe6';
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

// Visible air: drifting streaks and leaves inside an active current.
function drawCurrent(ctx, { current, push }, time, reduced) {
  const { x, y, w, h } = current;
  ctx.save();
  const haze = ctx.createLinearGradient(0, y + h, 0, y);
  haze.addColorStop(0, '#d9fff200');
  haze.addColorStop(0.5, '#d9fff218');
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
  });
}

function drawLier(ctx, temple, time) {
  const { lier, rope } = WIND_TEMPLE;
  drawAsset(ctx, 'windLier', lier, () => {
    stone(ctx, { x: lier.x + 8, y: lier.y, w: 10, h: lier.h }, 41, { moss: false });
    ctx.fillStyle = '#6b5236';
    ctx.fillRect(rope.x - 2, rope.top - 4, lier.x + 14 - rope.x, 5);
    const turn = temple.rope.state === 'up' ? 0 : time * 3;
    ctx.save();
    ctx.translate(lier.x + 13, lier.y + 18);
    ctx.rotate(turn);
    ctx.fillStyle = '#4a3826';
    ctx.fillRect(-8, -2, 16, 4);
    ctx.fillRect(-2, -8, 4, 16);
    ctx.restore();
  });
  // The long vine hangs from the winch arm.
  const top = { x: rope.x, y: rope.top };
  const grip = temple.ropeGrip();
  ctx.strokeStyle = '#355432';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(top.x, top.y);
  ctx.lineTo(grip.x, grip.y);
  ctx.stroke();
  ctx.fillStyle = '#4f7a3a';
  for (let y = top.y + 14; y < grip.y; y += 22) {
    const side = Math.round(y / 22) % 2 ? 1 : -1;
    ctx.fillRect(top.x + side * 2, y, side * 6, 3);
  }
}

export function drawWindTemple(ctx, temple, players, time, reduced) {
  const { ledgeA, ledgeB, ledge, pillar, beam, sluices, vents, rune, portal } = WIND_TEMPLE;
  const active = temple.activeVent;
  ctx.save();
  // Vent mouths and their currents.
  vents.forEach((vent, i) => {
    const { outlet } = vent;
    stone(ctx, outlet, 30 + i, { moss: false, tone: -8 });
    symbol(ctx, vent.symbol, outlet.x + outlet.w / 2, outlet.y - 10, 6, active === i);
    if (active === i) drawCurrent(ctx, vent, time, reduced);
  });
  drawLedge(ctx, ledgeA, 11);
  drawLedge(ctx, ledgeB, 12);
  stone(ctx, pillar, 15, { tone: -6 });
  drawLedge(ctx, ledge, 13);
  drawLedge(ctx, beam, 14);
  drawLier(ctx, temple, time);
  // Sluices on the lower shore and the heavy stones that cover them.
  sluices.forEach((sluice, i) => {
    ctx.fillStyle = '#1d1b16';
    ctx.fillRect(sluice.x, sluice.y, sluice.w, sluice.h);
    symbol(ctx, vents[i].symbol, sluice.x + sluice.w / 2, sluice.y - 12, 6, active === i);
  });
  for (const id of [0, 1]) {
    const rect = temple.stoneRect(id);
    drawAsset(ctx, 'windStone', rect, () => stone(ctx, rect, 21 + id));
  }
  const agile = players[AGILITY];
  const near = agile ? Math.max(0, 1 - Math.abs(agile.x - rune.x) / 160) : 0;
  runeStone(ctx, rune, 'agility', temple.size.phase === 'small' ? 1 : near, 9);
  // Dormant arch until both stand on the temple ledge, then a live portal.
  const arch = { x: portal.x - 8, y: portal.y - 10, w: portal.w + 16, h: portal.h + 10 };
  stone(ctx, { x: arch.x, y: arch.y, w: 8, h: arch.h }, 51);
  stone(ctx, { x: arch.x + arch.w - 8, y: arch.y, w: 8, h: arch.h }, 52);
  stone(ctx, { x: arch.x, y: arch.y, w: arch.w, h: 10 }, 53);
  if (temple.portalOpenAt !== null)
    drawPortal(ctx, portal, time, reduced, Math.min(1, (time - temple.portalOpenAt) * 2 + 0.01));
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
