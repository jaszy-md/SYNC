import { getPlayerSpriteBounds } from '../entities/player/playerRenderer.js';

// Control tips: a small key that hangs still above the object it belongs to. Only its glow pulses.
// Only rendering state lives here; all availability checks use the stage's existing guards.
// `size` is the height of a key in game pixels; everything inside the key scales along with it.
export const TIP = { size: 17, gap: 7, spacing: 5 };
// One tint per stage, taken from its own scenery.
export const TINTS = {
  1: {
    light: '#cdeeff',
    top: '#5fa6cc',
    bottom: '#2f6d94',
    lip: '#17405c',
    dark: '#0d2737',
    ink: '#f2fbff',
    glow: '#7fd0f7',
  },
  2: {
    light: '#dcf5bd',
    top: '#74a855',
    bottom: '#467a36',
    lip: '#24471f',
    dark: '#12290f',
    ink: '#f7ffec',
    glow: '#b5ec86',
  },
  3: {
    light: '#f3d3a2',
    top: '#93623a',
    bottom: '#653e20',
    lip: '#3a210f',
    dark: '#2c1a0d',
    ink: '#fff3dc',
    glow: '#ffe3a6',
  },
};
// The measures below are those of a key of 17 pixels high.
const UNIT = 17;
const FONT = '600 9.5px "Segoe UI", system-ui, sans-serif';
const PULSE_SECONDS = 1.8;
// An object that hangs higher than this above the heads gets its tip at head height.
const OVERHEAD_REACH = 110;
const animations = new WeakMap();
const reduced = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const ease = (t) => t * t * (3 - 2 * t);

let layer = null;
export const setTipLayer = (next) => (layer = next);
const paint = (ctx, draw) => (layer ? layer.paint(ctx, draw) : draw(ctx));

// 0 to 1 and back, calmly. Without motion the glow stays at one steady strength.
export function tipPulse(time) {
  return reduced() ? 0.6 : (1 - Math.cos((time / PULSE_SECONDS) * Math.PI * 2)) / 2;
}

const isRound = ({ kind, label }) => kind === 'controller' && [...label].length === 1;
function keyWidth(ctx, binding) {
  if (binding.label === 'Enter') return 19;
  if (isRound(binding)) return UNIT;
  ctx.font = FONT;
  return Math.max(16, ctx.measureText(binding.label).width + 9);
}
const tipWidth = (ctx, { state, binding }) =>
  ((state === 'waiting' ? 21 : keyWidth(ctx, binding)) * TIP.size) / UNIT;

function box(ctx, w, h, radius, y = 0) {
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2 + y, w, h, radius);
}
function vertical(ctx, from, to, ...colors) {
  const gradient = ctx.createLinearGradient(0, from, 0, to);
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
  return gradient;
}
function drawGlow(ctx, w, radius, tint, strength) {
  ctx.save();
  ctx.globalAlpha *= 0.25 + 0.65 * strength;
  ctx.shadowColor = tint.glow;
  // Shadows ignore the scale of the canvas, so a sharper canvas needs a wider blur.
  ctx.shadowBlur = (5 + 4 * strength) * (ctx.getTransform?.()?.a ?? 1);
  ctx.fillStyle = tint.glow;
  box(ctx, w - 1, UNIT - 1, radius);
  ctx.fill();
  ctx.restore();
}
function drawEnterArrow(ctx, y) {
  ctx.lineWidth = 1.3;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(4, y - 3);
  ctx.lineTo(4, y + 1);
  ctx.lineTo(-3.6, y + 1);
  ctx.moveTo(-1.2, y - 1.5);
  ctx.lineTo(-3.8, y + 1);
  ctx.lineTo(-1.2, y + 3.5);
  ctx.stroke();
}
function paintKey(ctx, binding, tint, pulse) {
  const w = keyWidth(ctx, binding),
    radius = isRound(binding) ? 7.5 : 4.5;
  drawGlow(ctx, w, radius, tint, pulse);
  ctx.fillStyle = tint.lip;
  box(ctx, w, 17, radius);
  ctx.fill();
  ctx.fillStyle = vertical(ctx, -8.5, 6.5, tint.top, tint.bottom);
  box(ctx, w, 15, radius, -1);
  ctx.fill();
  ctx.lineWidth = 0.7;
  ctx.strokeStyle = vertical(ctx, -8.5, 6.5, tint.light, tint.light + '30', tint.light + '00');
  box(ctx, w - 0.8, 14.2, radius - 0.4, -1);
  ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle = tint.ink;
  if (binding.label === 'Enter') drawEnterArrow(ctx, -1);
  else {
    ctx.font = FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(binding.label, 0, -0.5);
  }
  // Two controllers can show the same button: one dot for player 1, two dots for player 2.
  for (let i = 0; i < (binding.dots ?? 0); i++) {
    ctx.beginPath();
    ctx.arc((i - (binding.dots - 1) / 2) * 4.4, 11.6, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = tint.ink;
    ctx.strokeStyle = tint.dark;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fill();
  }
}

// Nothing to press yet: a dark, sunken key with a turning edge. Inside is what the player waits
// for: the lever of the partner, or the partner in person.
function paintWaiting(ctx, tint, time, waitFor) {
  const still = reduced();
  ctx.fillStyle = vertical(ctx, -10.5, 10.5, tint.dark, tint.lip);
  box(ctx, 21, 21, 5.5);
  ctx.fill();
  ctx.strokeStyle = tint.glow;
  ctx.lineWidth = 1.1;
  ctx.setLineDash([3.5, 2.8]);
  ctx.lineDashOffset = still ? 0 : -time * 7;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = ctx.fillStyle = tint.ink;
  if (waitFor === 'partner') {
    // A small figure that comes and goes: someone is missing here.
    ctx.globalAlpha *= 0.55 + 0.45 * tipPulse(time);
    ctx.beginPath();
    ctx.arc(0, -3.4, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-4.6, 0.6, 9.2, 5.6, [4, 4, 1, 1]);
    ctx.fill();
    return;
  }
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-4, 5.5);
  ctx.lineTo(4, 5.5);
  ctx.stroke();
  ctx.translate(0, 5);
  ctx.rotate(still ? -0.4 : Math.sin(time * 3) * 0.5);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -8);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -9, 2.1, 0, Math.PI * 2);
  ctx.fill();
}

// A single key with (x, y) as its center, for places that draw their own explanation.
export function drawKey(ctx, x, y, binding, stageId, time = 0) {
  paint(ctx, (c) => {
    c.save();
    c.translate(x, y);
    c.scale(TIP.size / UNIT, TIP.size / UNIT);
    paintKey(c, binding, TINTS[stageId], tipPulse(time));
    c.restore();
  });
}

const centerOf = (object) => object.x + (object.w ?? 0) / 2;
const sameSpot = (a, b) =>
  a === b || (Math.abs(centerOf(a) - centerOf(b)) < 4 && Math.abs(a.y - b.y) < 4);

// The bottom of the tip: just above a standing player's head at the object, so walking, jumping
// or crouching there never moves it. `at` is a fixed spot chosen by the stage.
function anchorOf(entry, headHeight) {
  const { player, object, at } = entry;
  if (at) return at;
  const bottom = object.y + (object.h ?? 0),
    feet = player.y + player.h;
  if (player.grounded) entry.floor = feet;
  const head = (entry.floor ?? bottom) - headHeight;
  const overhead = bottom < head && head - object.y < OVERHEAD_REACH;
  return { x: centerOf(object), y: (overhead ? object.y : head) - TIP.gap };
}

// How far a speech bubble moves up so that it never covers a tip near its speaker.
export function tipLift(stage, id) {
  const player = stage.players?.[id];
  if (!player) return 0;
  const lifts = (animations.get(stage)?.entries ?? []).map(({ x, y, opacity }) => {
    const rise = player.y - (y - TIP.size),
      beside = Math.abs(x - player.x - player.w / 2);
    if (rise <= 0 || rise > 90) return 0;
    return rise * ease(opacity) * Math.max(0, Math.min(1, (110 - beside) / 15));
  });
  return Math.max(0, ...lifts);
}

// Several objects in reach still take one press of the same button: one tip is enough. The tip
// stays where it is as long as its object is in reach, and otherwise takes the nearest one.
function chooseHints(hints, entries) {
  const chosen = new Map();
  const distance = ({ player, object, at }) => Math.abs(centerOf(at ?? object) - centerOf(player));
  for (const hint of hints) {
    // Something to press goes before something to wait for.
    if (hint.state && hints.some((h) => h.player === hint.player && !h.state)) continue;
    const key = [hint.player.id, hint.state ?? hint.binding.label].join(),
      spot = hint.at ?? hint.object,
      current = entries.find((e) => e.key === key && e.visible && sameSpot(e.spot, spot)),
      other = chosen.get(key);
    if (!other || (!other.current && (current || distance(hint) < distance(other.hint))))
      chosen.set(key, { hint, spot, current });
  }
  return chosen;
}

// hints: { player, binding, object, state?: 'waiting', waitFor?: 'partner', at?: { x, y } }. `area`
// is the visible part of the world, `scaleFor` how much larger than normal a player is drawn.
export function drawControlHints(ctx, stage, hints, { area, scaleFor = () => 1 } = {}) {
  let animation = animations.get(stage);
  if (!animation) {
    animation = { time: stage.time, entries: [] };
    animations.set(stage, animation);
  }
  const elapsed = Math.max(0, Math.min(0.05, stage.time - animation.time));
  animation.time = stage.time;
  // The tallest of the two: tips of both players at one object then hang at the same height.
  const headHeight = Math.max(
    0,
    ...(stage.players ?? hints.map(({ player }) => player)).map(
      (p) => getPlayerSpriteBounds(p, 'idle').h * Math.max(1, scaleFor(p)),
    ),
  );
  const chosen = chooseHints(hints, animation.entries);
  animation.entries.forEach((entry) => (entry.visible = false));
  for (const [key, { hint, spot }] of chosen) {
    let entry = animation.entries.find((e) => e.key === key && sameSpot(e.spot, spot));
    if (!entry) animation.entries.push((entry = { key, opacity: 0 }));
    Object.assign(entry, { at: undefined, waitFor: undefined }, hint, { spot, visible: true });
    Object.assign(entry, anchorOf(entry, headHeight));
  }
  for (const entry of animation.entries)
    entry.opacity = Math.max(
      0,
      Math.min(1, entry.opacity + elapsed / (entry.visible ? 0.14 : -0.12)),
    );
  animation.entries = animation.entries.filter((entry) => entry.visible || entry.opacity > 0);
  if (!animation.entries.length) return;

  const bounds = area ?? { x: 0, y: 0, w: ctx.canvas.width };
  const tips = animation.entries
    .filter((entry) => entry.opacity > 0)
    .map((entry) => ({ entry, x: entry.x, y: entry.y, w: tipWidth(ctx, entry) }))
    .sort((a, b) => a.x - b.x || a.entry.player.id - b.entry.player.id);
  // Both players at one object: the two tips hang side by side.
  for (let i = 1; i < tips.length; i++) {
    const a = tips[i - 1],
      b = tips[i];
    if (!a.entry.visible || !b.entry.visible || Math.abs(a.y - b.y) > TIP.size + 6) continue;
    const overlap = (a.w + b.w) / 2 + TIP.spacing - (b.x - a.x);
    if (overlap <= 0) continue;
    const shift = (overlap / 2) * ease(Math.min(a.entry.opacity, b.entry.opacity));
    a.x -= shift;
    b.x += shift;
  }
  paint(ctx, (c) => {
    for (const { entry, x, y, w } of tips) {
      const left = bounds.x + w / 2 + 8;
      c.save();
      c.globalAlpha *= ease(entry.opacity);
      c.translate(
        Math.max(left, Math.min(bounds.x + bounds.w - w / 2 - 8, x)),
        Math.max(bounds.y + TIP.size + 8, y) - TIP.size / 2,
      );
      c.scale(TIP.size / UNIT, TIP.size / UNIT);
      if (entry.state === 'waiting') paintWaiting(c, TINTS[stage.id], stage.time, entry.waitFor);
      else paintKey(c, entry.binding, TINTS[stage.id], tipPulse(stage.time));
      c.restore();
    }
  });
}
