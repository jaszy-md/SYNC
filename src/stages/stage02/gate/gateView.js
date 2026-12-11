import {
  PLAYER_CROUCH_HEIGHT,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
} from '../../../entities/player/playerConfig.js';
import { GATE, INTRO_RUNES } from '../stage02Layout.js';
import { AGILITY, INTRO_TIMING, STRENGTH } from '../powers/ancientEnergy.js';
import { drawAsset } from './gateAssets.js';

// Rendering only. Every rectangle comes from the layout/gameplay state; replace any drawing
// with an image through gateAssets.js without touching puzzle logic.
const BLUE = '#5fdcff';
const GOLD = '#ffb347';
const ease = (t) => t * t * (3 - 2 * t);
const clamp = (value) => Math.max(0, Math.min(1, value));
// Arc-based oval (keeps ctx.ellipse free for the shared portal renderer).
function oval(ctx, x, y, rx, ry) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.restore();
}
const hash = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

export function stone(ctx, { x, y, w, h }, seed = 1, { moss = true, tone = 0 } = {}) {
  ctx.save();
  const gradient = ctx.createLinearGradient(x, y, x, y + h);
  gradient.addColorStop(0, `hsl(${45 + tone}, 9%, ${44 + tone / 4}%)`);
  gradient.addColorStop(1, `hsl(${40 + tone}, 10%, ${26 + tone / 4}%)`);
  ctx.fillStyle = gradient;
  ctx.strokeStyle = '#1f1c16';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 3);
  ctx.fill();
  ctx.stroke();
  ctx.clip();
  // Weathered courses and cracks.
  ctx.strokeStyle = '#00000038';
  ctx.lineWidth = 1.5;
  const course = 22;
  for (let row = y + course; row < y + h; row += course) {
    ctx.beginPath();
    ctx.moveTo(x, row);
    ctx.lineTo(x + w, row);
    ctx.stroke();
    const offset = ((row / course) % 2) * 14 + hash(seed + row) * 10;
    for (let col = x + offset + 18; col < x + w; col += 34) {
      ctx.beginPath();
      ctx.moveTo(col, row - course);
      ctx.lineTo(col, row);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = '#1a171266';
  for (let i = 0; i < Math.max(1, (w * h) / 6000); i++) {
    const cx = x + hash(seed * 3 + i) * w,
      cy = y + hash(seed * 7 + i) * h;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 5, cy + 7);
    ctx.lineTo(cx + 2, cy + 13);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff10';
  ctx.fillRect(x, y, w, 3);
  if (moss) {
    ctx.fillStyle = '#4f6b2c';
    for (let i = 0; i < w / 9; i++) {
      const mx = x + hash(seed + i * 1.7) * w;
      ctx.beginPath();
      oval(ctx, mx, y + 1, 4 + hash(seed + i) * 6, 2 + hash(i + seed * 2) * 4);
      ctx.fill();
    }
    ctx.fillStyle = '#6f8c3a';
    for (let i = 0; i < w / 18; i++) {
      const mx = x + hash(seed * 5 + i) * w;
      ctx.fillRect(mx, y, 3, 2 + hash(seed + i * 3) * 3);
    }
  }
  ctx.restore();
}

function glyph(ctx, kind, cx, cy, size, color, glow) {
  ctx.save();
  ctx.strokeStyle = glow > 0.05 ? color : '#2a271f';
  ctx.globalAlpha = 0.55 + glow * 0.45;
  ctx.shadowColor = color;
  ctx.shadowBlur = 14 * glow;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (kind === 'agility') {
    // Inward chevrons around a small diamond: "become small".
    const s = size;
    ctx.moveTo(cx - s, cy - s * 0.6);
    ctx.lineTo(cx - s * 0.45, cy);
    ctx.lineTo(cx - s, cy + s * 0.6);
    ctx.moveTo(cx + s, cy - s * 0.6);
    ctx.lineTo(cx + s * 0.45, cy);
    ctx.lineTo(cx + s, cy + s * 0.6);
    ctx.moveTo(cx, cy - s * 0.3);
    ctx.lineTo(cx + s * 0.22, cy);
    ctx.lineTo(cx, cy + s * 0.3);
    ctx.lineTo(cx - s * 0.22, cy);
    ctx.closePath();
  } else {
    // Mountain with a bar: "carry weight".
    const s = size;
    ctx.moveTo(cx - s, cy + s * 0.7);
    ctx.lineTo(cx, cy - s * 0.7);
    ctx.lineTo(cx + s, cy + s * 0.7);
    ctx.closePath();
    ctx.moveTo(cx - s * 0.9, cy - s * 0.05);
    ctx.lineTo(cx + s * 0.9, cy - s * 0.05);
  }
  ctx.stroke();
  ctx.restore();
}

export function runeStone(ctx, rect, kind, glow, seed) {
  const color = kind === 'agility' ? BLUE : GOLD;
  const { x, y, w, h } = rect;
  ctx.save();
  if (glow > 0.05) {
    const halo = ctx.createRadialGradient(
      x + w / 2,
      y + h * 0.45,
      2,
      x + w / 2,
      y + h * 0.45,
      w * 1.6,
    );
    halo.addColorStop(
      0,
      color +
        Math.round(glow * 90)
          .toString(16)
          .padStart(2, '0'),
    );
    halo.addColorStop(1, color + '00');
    ctx.fillStyle = halo;
    ctx.fillRect(x - w * 1.6, y - w, w * 4.2, h + w * 1.6);
  }
  ctx.fillStyle = '#00000040';
  ctx.beginPath();
  oval(ctx, x + w / 2, y + h, w * 0.75, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 2, y + h);
  ctx.lineTo(x, y + h * 0.3);
  ctx.quadraticCurveTo(x + w / 2, y - 6, x + w, y + h * 0.3);
  ctx.lineTo(x + w - 2, y + h);
  ctx.closePath();
  ctx.clip();
  stone(ctx, { x: x - 2, y: y - 6, w: w + 4, h: h + 6 }, seed, { tone: -4 });
  ctx.restore();
  glyph(ctx, kind, x + w / 2, y + h * 0.48, w * 0.3, color, glow);
}

export function drawIntroRunes(ctx, energy, powers, time, reduced) {
  INTRO_RUNES.forEach((rune, id) => {
    const pulse = reduced ? 1 : 0.85 + Math.sin(time * 2.4 + id) * 0.15;
    const awake = powers.granted ? 0.55 * pulse : 0;
    const active = energy.state === 'channel' ? clamp(energy.elapsed / INTRO_TIMING.beam) : 0;
    const glow = Math.max(awake, active, energy.proximity[id] * 0.45);
    drawAsset(ctx, id === AGILITY ? 'runeAgility' : 'runeStrength', rune, () =>
      runeStone(ctx, rune, id === AGILITY ? 'agility' : 'strength', glow, 11 + id * 5),
    );
  });
}

function particles(ctx, x, y, color, t, count, spread, seed) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  for (let i = 0; i < count; i++) {
    const life = (t * (0.7 + hash(seed + i) * 0.6) + hash(i * 3 + seed)) % 1;
    const angle = hash(i * 7 + seed) * Math.PI * 2;
    const r = spread * life;
    ctx.globalAlpha = (1 - life) * 0.9;
    ctx.fillRect(x + Math.cos(angle) * r, y + Math.sin(angle) * r * 0.7 - life * 18, 3, 3);
  }
  ctx.restore();
}

// Energy streams from each rune to its player, then a burst as the power is received.
export function drawEnergyFlow(ctx, energy, players, reduced) {
  if (energy.state !== 'channel') return;
  const t = energy.elapsed;
  players.forEach((player, id) => {
    const rune = INTRO_RUNES[id];
    if (!rune || !player) return;
    const color = id === AGILITY ? BLUE : GOLD;
    const sx = rune.x + rune.w / 2,
      sy = rune.y + rune.h * 0.45;
    const px = player.x + player.w / 2,
      py = player.y + player.h * 0.45;
    const beam =
      clamp((t - INTRO_TIMING.beam * 0.6) / 0.5) * clamp((INTRO_TIMING.unlock - t) / 0.6);
    if (beam > 0) {
      ctx.save();
      ctx.globalAlpha = beam;
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
      ctx.lineCap = 'round';
      for (const [width, alpha] of [
        [7, 0.25],
        [2.5, 0.9],
      ]) {
        ctx.globalAlpha = beam * alpha;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        const wave = reduced ? 0 : Math.sin(t * 9 + id) * 12;
        ctx.quadraticCurveTo((sx + px) / 2, Math.min(sy, py) - 50 + wave, px, py);
        ctx.stroke();
      }
      ctx.restore();
      if (!reduced) {
        // Motes travelling along the stream.
        ctx.save();
        ctx.fillStyle = color;
        for (let i = 0; i < 8; i++) {
          const k = (t * 1.6 + i / 8) % 1;
          const mx = (1 - k) ** 2 * sx + 2 * (1 - k) * k * ((sx + px) / 2) + k ** 2 * px;
          const my = (1 - k) ** 2 * sy + 2 * (1 - k) * k * (Math.min(sy, py) - 50) + k ** 2 * py;
          ctx.globalAlpha = beam * 0.9;
          ctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
        }
        ctx.restore();
      }
    }
    const burst = t - INTRO_TIMING.grant;
    if (burst > -0.3 && burst < 1.6) {
      const aura = clamp(1 - Math.abs(burst) / 1.6);
      ctx.save();
      ctx.globalAlpha = aura * 0.6;
      const halo = ctx.createRadialGradient(px, py, 4, px, py, 46);
      halo.addColorStop(0, color);
      halo.addColorStop(1, color + '00');
      ctx.fillStyle = halo;
      ctx.fillRect(px - 50, py - 50, 100, 100);
      ctx.restore();
      if (!reduced) particles(ctx, px, py, color, t, 18, 40, id * 13);
    }
  });
}

function temple(ctx, gate, time, reduced) {
  const { pillarLeft: left, pillarRight: right, lintel, foundation, tunnel } = GATE;
  const frame = { x: left.x - 14, y: lintel.y - 96, w: right.x + right.w - left.x + 28, h: 0 };
  frame.h = foundation.y + foundation.h - frame.y;
  drawAsset(ctx, 'temple', frame, () => {
    // Stepped roof and carved frieze above the gate.
    stone(ctx, { x: frame.x + 30, y: frame.y, w: frame.w - 60, h: 34 }, 3, { tone: -6 });
    stone(ctx, { x: frame.x + 8, y: frame.y + 30, w: frame.w - 16, h: 36 }, 4, { moss: true });
    stone(ctx, { x: frame.x, y: lintel.y - 32, w: frame.w, h: 34 }, 5, { moss: false });
    ctx.save();
    ctx.strokeStyle = '#2c281f';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const fx = frame.x + 26 + i * ((frame.w - 52) / 5);
      ctx.beginPath();
      ctx.arc(fx, frame.y + 48, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    stone(ctx, left, 6);
    stone(ctx, right, 7);
    stone(ctx, lintel, 8, { moss: false });
    // Hanging roots over the facade.
    ctx.save();
    ctx.strokeStyle = '#3f5a24';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const vx = frame.x + 16 + i * 52 + hash(i) * 20;
      const sway = reduced ? 0 : Math.sin(time * 1.2 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(vx, frame.y + 4);
      ctx.quadraticCurveTo(vx + sway + 6, frame.y + 60, vx + sway, frame.y + 70 + hash(i + 9) * 80);
      ctx.stroke();
    }
    ctx.restore();
  });
  // Foundation with the low crawl tunnel underneath.
  stone(ctx, foundation, 9, { moss: true, tone: -3 });
  ctx.save();
  const shade = ctx.createLinearGradient(0, tunnel.y, 0, tunnel.y + tunnel.h);
  shade.addColorStop(0, '#07090a');
  shade.addColorStop(1, '#1b1a14');
  ctx.fillStyle = shade;
  ctx.fillRect(tunnel.x, tunnel.y, tunnel.w, tunnel.h);
  ctx.fillStyle = '#3a372d';
  for (let x = tunnel.x; x < tunnel.x + tunnel.w; x += 16) ctx.fillRect(x, tunnel.y, 9, 3);
  ctx.restore();
  // Door, sliding up behind the lintel.
  const door = gate.doorRect;
  if (door.h > 0.5) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(GATE.door.x, GATE.door.y, GATE.door.w, GATE.door.h);
    ctx.clip();
    const shift = GATE.door.h - door.h;
    const shaken = gate.door.state === 'opening' && !reduced ? Math.sin(time * 60) * 1.2 : 0;
    const rect = { x: door.x + shaken, y: door.y - shift, w: door.w, h: GATE.door.h };
    drawAsset(ctx, 'door', rect, () => {
      stone(ctx, rect, 12, { moss: false, tone: 4 });
      ctx.strokeStyle = '#231f18';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rect.x + rect.w / 2, rect.y + 6);
      ctx.lineTo(rect.x + rect.w / 2, rect.y + rect.h - 6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rect.x + rect.w / 2, rect.y + rect.h * 0.42, 20, 0, Math.PI * 2);
      ctx.stroke();
      glyph(
        ctx,
        'agility',
        rect.x + rect.w / 2 - 6,
        rect.y + rect.h * 0.42,
        7,
        BLUE,
        gate.lock.on ? 0.7 : 0,
      );
      glyph(
        ctx,
        'strength',
        rect.x + rect.w / 2 + 7,
        rect.y + rect.h * 0.42,
        7,
        GOLD,
        gate.lever.on ? 0.7 : 0,
      );
    });
    ctx.restore();
  }
  if (gate.door.state === 'open') {
    const opening = { ...GATE.door, h: GATE.foundation.y - GATE.door.y };
    drawPortal(
      ctx,
      opening,
      time,
      reduced,
      reduced ? 1 : Math.min(1, (time - (gate.openedAt ?? 0)) * 1.5),
    );
    return;
  }
  if (door.h <= 0.5 || gate.door.state !== 'locked') {
    ctx.save();
    ctx.fillStyle = '#0d120c88';
    ctx.fillRect(
      GATE.door.x,
      GATE.door.y + GATE.door.h - (GATE.door.h - door.h),
      GATE.door.w,
      GATE.door.h - door.h,
    );
    ctx.restore();
  }
}

function lever(ctx, gate, highlight) {
  const r = GATE.lever;
  drawAsset(ctx, 'lever', r, () => {
    stone(ctx, { x: r.x - 4, y: r.y + r.h - 24, w: r.w + 8, h: 24 }, 21, { tone: -5 });
    const pivotX = r.x + r.w / 2,
      pivotY = r.y + r.h - 22;
    const angle = -0.75 + gate.lever.pull * 1.5;
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(angle);
    ctx.fillStyle = '#5b3c22';
    ctx.strokeStyle = '#24160b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-4, -48, 8, 50, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6d6a60';
    ctx.fillRect(-6, -40, 12, 5);
    ctx.fillStyle = gate.lever.on ? GOLD : '#7a5a3a';
    if (gate.lever.on || highlight) {
      ctx.shadowColor = GOLD;
      ctx.shadowBlur = gate.lever.on ? 14 : 6;
    }
    ctx.beginPath();
    ctx.arc(0, -50, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#3d3a31';
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 5, 0, Math.PI * 2);
    ctx.fill();
  });
}

function lock(ctx, gate, time, highlight) {
  const r = GATE.lock;
  drawAsset(ctx, 'lock', r, () => {
    stone(ctx, r, 31, { tone: -2 });
    const cx = r.x + r.w / 2,
      cy = r.y + 30;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(gate.lock.turn * Math.PI * 0.5 + (gate.door.state === 'opening' ? time * 2 : 0));
    ctx.fillStyle = '#4a4538';
    ctx.strokeStyle = gate.lock.on ? BLUE : '#2a271f';
    if (gate.lock.on || highlight) {
      ctx.shadowColor = BLUE;
      ctx.shadowBlur = gate.lock.on ? 14 : 6;
    }
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.lineTo(Math.cos(a + 0.2) * 10, Math.sin(a + 0.2) * 10);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2a271f';
    ctx.fillRect(-2, -10, 4, 20);
    ctx.restore();
  });
}

// Status lamps on the lintel: off, one active (pulsing, waiting), both, unlocked.
function status(ctx, gate, time, reduced) {
  const { lintel } = GATE;
  const lamps = [
    [lintel.x + 28, gate.lock.on, BLUE],
    [lintel.x + lintel.w - 28, gate.lever.on, GOLD],
  ];
  const open = gate.door.state !== 'locked';
  const waiting = !open && gate.lock.on !== gate.lever.on;
  for (const [x, on, color] of lamps) {
    const pulse = waiting && on && !reduced ? 0.6 + Math.sin(time * 8) * 0.4 : 1;
    ctx.save();
    ctx.fillStyle = open ? '#b9f27c' : on ? color : '#2b281f';
    ctx.globalAlpha = on || open ? pulse : 1;
    ctx.shadowColor = open ? '#b9f27c' : color;
    ctx.shadowBlur = on || open ? 14 : 0;
    ctx.beginPath();
    ctx.arc(x, lintel.y + lintel.h / 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (gate.sync > 0 && !open) {
    ctx.save();
    ctx.strokeStyle = '#f4f0d0';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.moveTo(lintel.x + 36, lintel.y + lintel.h / 2);
    ctx.lineTo(
      lintel.x + 36 + (lintel.w - 72) * Math.min(1, gate.sync / 0.45),
      lintel.y + lintel.h / 2,
    );
    ctx.stroke();
    ctx.restore();
  }
}

export function drawGateScene(ctx, gate, players, time, reduced) {
  temple(ctx, gate, time, reduced);
  status(ctx, gate, time, reduced);
  const agile = players[AGILITY];
  const near = (rect, range = 90) =>
    agile && Math.abs(agile.x + agile.w / 2 - (rect.x + rect.w / 2)) < range;
  const pulse = reduced ? 1 : 0.8 + Math.sin(time * 3) * 0.2;
  for (const [rect, seed] of [
    [GATE.rune, 41],
    [GATE.returnRune, 43],
  ]) {
    const glow = near(rect) && gate.size.phase === 'normal' ? 0.9 * pulse : 0.3 * pulse;
    drawAsset(ctx, 'shrinkRune', rect, () => runeStone(ctx, rect, 'agility', glow, seed));
  }
  lever(ctx, gate, players[STRENGTH] && Math.abs(players[STRENGTH].x - GATE.lever.x) < 70);
  lock(ctx, gate, time, near(GATE.lock, 70));
  const block = gate.blockRect;
  drawAsset(ctx, 'block', block, () => {
    stone(ctx, block, 51, { tone: -8 });
    ctx.save();
    ctx.strokeStyle = '#1f1c16';
    ctx.lineWidth = 2;
    ctx.strokeRect(block.x + 8, block.y + 10, block.w - 16, block.h - 18);
    ctx.restore();
    if (gate.block.moving && !reduced)
      particles(ctx, block.x + block.w, block.y + block.h - 4, '#9a8f74', time, 10, 18, 5);
  });
  const anyoneNear = players.some(
    (p) => p && Math.abs(p.x + p.w / 2 - (block.x + block.w / 2)) < 90,
  );
  if (!gate.blockMoved && !gate.block.moving && anyoneNear)
    drawGrabIcon(
      ctx,
      block.x + block.w / 2,
      block.y - 22 + (reduced ? 0 : Math.sin(time * 2.4) * 2),
    );
}

// Grab badge above the heavy stone block: a hand closing on a handle.
function drawGrabIcon(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = 'rgba(14, 22, 20, 0.82)';
  ctx.strokeStyle = '#f0b25a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f3e6c8';
  ctx.beginPath();
  ctx.roundRect(x - 6, y - 1, 12, 9, 3);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.roundRect(x - 6 + i * 3.2, y - 7 + (i === 0 || i === 3 ? 2 : 0), 2.6, 8, 1.3);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.roundRect(x + 5, y - 1, 4, 3, 1.5);
  ctx.fill();
  ctx.restore();
}

export function drawGateEffects(ctx, gate, time, reduced) {
  for (const effect of gate.effects) {
    const t = (time - effect.at) / 1.2;
    ctx.save();
    const color = effect.color ?? BLUE;
    ctx.globalAlpha = clamp(1 - t);
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 2;
    const r = effect.kind === 'shrink' ? 34 * (1 - t) + 6 : 8 + 30 * t;
    ctx.beginPath();
    oval(ctx, effect.x, effect.y - 18, r * 0.7, r);
    ctx.stroke();
    ctx.restore();
    if (!reduced) particles(ctx, effect.x, effect.y - 16, color, time - effect.at, 14, 30, 77);
  }
}

// Blue, flowing portal surface (gate doorway and maze entrance).
export function drawPortal(ctx, rect, time, reduced, alpha = 1) {
  const { x, y, w, h } = rect;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const base = ctx.createLinearGradient(x, y, x, y + h);
  base.addColorStop(0, '#0b3a66');
  base.addColorStop(0.5, '#1f8fd6');
  base.addColorStop(1, '#0b3a66');
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  const t = reduced ? 0 : time;
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    ctx.strokeStyle = i % 2 ? '#7fe6ff88' : '#c8f6ff55';
    ctx.beginPath();
    for (let k = 0; k <= 12; k++) {
      const py = y + (k / 12) * h;
      const px = x + w * (0.1 + i * 0.13) + Math.sin(py * 0.05 + t * 2.4 + i) * w * 0.08;
      if (k) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#e6fbff';
  for (let i = 0; i < 14; i++) {
    const k = (t * 0.35 + hash(i)) % 1;
    ctx.globalAlpha = alpha * (1 - k) * 0.9;
    ctx.fillRect(x + hash(i * 5) * w, y + h - k * h, 2, 2);
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = '#7fe6ff';
  ctx.shadowColor = '#38cfff';
  ctx.shadowBlur = 16;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.restore();
}

// Short completion banner plus light through the opened gate; fades out by itself.
export function drawTaskComplete(ctx, gate, time, width) {
  if (gate.door.state === 'locked') return;
  const { door } = GATE;
  const light = gate.door.state === 'opening' ? ease(gate.door.progress) : 1;
  ctx.save();
  const glow = ctx.createLinearGradient(door.x, 0, door.x + door.w, 0);
  glow.addColorStop(0, '#fff3c000');
  glow.addColorStop(0.5, '#fff3c0');
  glow.addColorStop(1, '#fff3c000');
  ctx.globalAlpha = 0.35 * light;
  ctx.fillStyle = glow;
  ctx.fillRect(door.x, door.y, door.w, door.h);
  ctx.restore();
  if (gate.openedAt === undefined) return;
  drawSecretBanner(ctx, 1, time - gate.openedAt, width);
}

// "SECRET TASK / PART n COMPLETE" banner, fading in and out over six seconds.
export function drawSecretBanner(ctx, part, t, width) {
  const alpha = Math.min(1, t * 3, Math.max(0, (6 - t) * 1.5));
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0d1a12d9';
  ctx.strokeStyle = '#b9f27c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(width / 2 - 190, 104, 380, 64, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b9f27c';
  ctx.font = '700 13px ui-monospace, monospace';
  ctx.fillText('SECRET TASK', width / 2, 128);
  ctx.fillStyle = '#eff4e6';
  ctx.font = '800 20px ui-monospace, monospace';
  ctx.fillText(`PART ${part} COMPLETE!`, width / 2, 154);
  ctx.restore();
}

// Pulsing chevrons at the far edge: the way on to the Forgotten Gate.
export function drawExitArrow(ctx, x, y, time, reduced) {
  ctx.save();
  ctx.strokeStyle = '#f3e7b8';
  ctx.shadowColor = '#f3e7b8';
  ctx.shadowBlur = 8;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const shift = reduced ? 0 : ((time * 1.4 + i * 0.5) % 1) * 8;
    ctx.globalAlpha = 0.85 - i * 0.3;
    ctx.beginPath();
    ctx.moveTo(x + i * 12 + shift, y - 9);
    ctx.lineTo(x + i * 12 + shift + 8, y);
    ctx.lineTo(x + i * 12 + shift, y + 9);
    ctx.stroke();
  }
  ctx.restore();
}

// Draws a resized player with its normal animations, scaled around the feet.
export function drawScaledPlayer(ctx, player) {
  const scale = player.sizeScale ?? 1;
  if (scale === 1) {
    player.draw(ctx);
    return;
  }
  const { x, y, w, h } = player;
  const cx = x + w / 2,
    feet = y + h;
  const fullW = PLAYER_WIDTH,
    fullH = player.crouched ? PLAYER_CROUCH_HEIGHT : PLAYER_HEIGHT;
  ctx.save();
  ctx.translate(cx, feet);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -feet);
  Object.assign(player, { x: cx - fullW / 2, y: feet - fullH, w: fullW, h: fullH });
  try {
    player.draw(ctx);
  } finally {
    Object.assign(player, { x, y, w, h });
    ctx.restore();
  }
}
