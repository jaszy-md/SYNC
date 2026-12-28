import { assetUrl } from '../../core/assetUrl.js';
import { heldItems } from '../../core/inventory.js';
import { getCharacterImage } from '../../entities/player/characterAssets.js';
import { drawGauntlet } from '../../stages/stage03/tomb/gauntletView.js';

// Each player has one panel: portrait, health and, attached to it, the items they hold.
export const HOLDER = {
  x: 18,
  y: 14,
  h: 30,
  health: 150,
  slot: 24,
  gap: 4,
  minSlots: 2,
  apart: 16,
};
const ACCENT = { 1: '#79aeb9', 2: '#74b98a', 3: '#d5b066' };
const ARRIVAL = 0.5;
const IMAGES = {
  blaster: assetUrl('/assets/images/stage01/gun.png'),
  hammer: assetUrl('/assets/images/stage2/crafting/hammer.png'),
  planks: assetUrl('/assets/images/stage2/crafting/plank-a.png'),
  'sun-staff': assetUrl('/assets/images/stage03/tomb/sun-staff.png'),
};
// Only presentation: the moment an item appeared, for a short arrival flash.
const arrivals = new WeakMap();

function drawnIcon(ctx, item) {
  ctx.lineWidth = 2.5;
  if (item === 'relic-gauntlet') drawGauntlet(ctx, 0.75);
  else if (item === 'key') {
    ctx.strokeStyle = '#ffe58b';
    ctx.beginPath();
    ctx.arc(-5, 0, 4, 0, Math.PI * 2);
    ctx.moveTo(-1, 0);
    ctx.lineTo(9, 0);
    ctx.lineTo(9, 5);
    ctx.moveTo(5, 0);
    ctx.lineTo(5, 4);
    ctx.stroke();
  } else if (item === 'battery') {
    ctx.fillStyle = '#b1a77c';
    ctx.fillRect(-6, -7, 12, 16);
    ctx.fillStyle = '#86d3a0';
    ctx.fillRect(-3, -10, 6, 3);
    ctx.fillRect(-4, -4, 3, 10);
  } else if (item === 'spray') {
    ctx.fillStyle = '#7fd0d8';
    ctx.fillRect(-5, -3, 10, 13);
    ctx.fillStyle = '#e6f3ee';
    ctx.fillRect(-3, -8, 6, 5);
    ctx.fillRect(-8, -8, 5, 3);
  } else if (item === 'brush') {
    ctx.fillStyle = '#b98a54';
    ctx.fillRect(-2, -10, 4, 12);
    ctx.fillStyle = '#f0dfae';
    ctx.fillRect(-6, 2, 12, 7);
  } else {
    ctx.fillStyle = '#74e99e';
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(8, -1);
    ctx.lineTo(0, 9);
    ctx.lineTo(-8, -1);
    ctx.fill();
  }
}

function drawItemIcon(ctx, item, x, y) {
  ctx.save();
  ctx.translate(x, y);
  const image = getCharacterImage(IMAGES[item]);
  if (image) {
    // Long tools hang diagonally; the staff shows its recognisable sun head.
    const staff = item === 'sun-staff';
    const crop = staff
      ? { x: 250, y: 0, w: 425, h: 860 }
      : { x: 0, y: 0, w: image.naturalWidth, h: image.naturalHeight };
    const scale = (staff ? 25 : 21) / Math.max(crop.w, crop.h);
    if (staff || item === 'hammer') ctx.rotate(0.6);
    ctx.drawImage(
      image,
      crop.x,
      crop.y,
      crop.w,
      crop.h,
      (-crop.w * scale) / 2,
      (-crop.h * scale) / 2,
      crop.w * scale,
      crop.h * scale,
    );
  } else if (!IMAGES[item]) drawnIcon(ctx, item);
  ctx.restore();
}

export function holderLayout(held) {
  let x = HOLDER.x;
  return held.map((items) => {
    const slots = Math.max(HOLDER.minSlots, items.length);
    const w = HOLDER.health + slots * (HOLDER.slot + HOLDER.gap) + 3;
    const panel = { x, w, slots, items };
    x += w + HOLDER.apart;
    return panel;
  });
}
export const healthLayout = (stage) => holderLayout(heldItems(stage));

export function drawItemSlots(ctx, stage, panels) {
  const now = stage.time ?? 0;
  let seen = arrivals.get(stage);
  if (!seen) arrivals.set(stage, (seen = new Map()));
  const accent = ACCENT[stage.id] ?? ACCENT[1];
  ctx.save();
  panels.forEach(({ x, slots, items }, id) => {
    for (let i = 0; i < slots; i++) {
      const sx = x + HOLDER.health + i * (HOLDER.slot + HOLDER.gap),
        sy = HOLDER.y + 3,
        item = items[i],
        key = id + ':' + item;
      if (item && !seen.has(key)) seen.set(key, now);
      const age = item ? now - seen.get(key) : ARRIVAL;
      ctx.fillStyle = item ? '#1d3546' : '#101f2c';
      ctx.fillRect(sx, sy, HOLDER.slot, HOLDER.slot);
      ctx.globalAlpha = item ? 1 : 0.35;
      ctx.strokeStyle = age < ARRIVAL ? '#fff3c4' : accent;
      ctx.lineWidth = 1;
      ctx.strokeRect(sx + 0.5, sy + 0.5, HOLDER.slot - 1, HOLDER.slot - 1);
      ctx.globalAlpha = 1;
      if (item) drawItemIcon(ctx, item, sx + HOLDER.slot / 2, sy + HOLDER.slot / 2);
    }
    for (const key of seen.keys())
      if (key.startsWith(id + ':') && !items.includes(key.slice(2))) seen.delete(key);
  });
  ctx.restore();
}
