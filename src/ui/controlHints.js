import { PLAYER_HEIGHT } from '../entities/player/playerConfig.js';
import { getPlayerSpriteBounds } from '../entities/player/playerRenderer.js';

// Control tips: one key per player, always at the same distance above the visible head.
// Only rendering state lives here; all availability checks use the stage's existing guards.
export const TIP = { size: 24, gap: 7, pointer: 6, spacing: 6 };
export const PLAYER_COLORS = ['#64e4ff', '#b79bff'];
const TIP_HEIGHT = TIP.gap + TIP.pointer + TIP.size;
const FONT = '700 13px system-ui, sans-serif';
const animations = new WeakMap();
const reduced = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// The idle sprite, scaled with the hitbox: steady while walking, lower when crouched or shrunk.
export function headTop(player, scale = 1) {
  const idle = getPlayerSpriteBounds(player, 'idle').h;
  return player.y + player.h - idle * (player.h / PLAYER_HEIGHT) * scale;
}

// How far a speech bubble moves up so that it never covers the tip of the same player.
export function tipLift(stage, id) {
  const entries = animations.get(stage)?.entries ?? [];
  return (
    Math.max(0, ...entries.filter((e) => e.id === id && !e.at).map((e) => e.opacity)) * TIP_HEIGHT
  );
}

const isRound = ({ kind, label }) => kind === 'controller' && [...label].length === 1;
function tipWidth(ctx, { state, binding }) {
  if (state === 'waiting') return TIP.size + 8;
  ctx.font = FONT;
  return isRound(binding)
    ? TIP.size
    : Math.max(TIP.size, ctx.measureText(binding.label).width + 16);
}

// A keyboard key with a visible lower edge, or a round controller button. (x, y) is the center.
export function drawKey(ctx, x, y, binding, color, press = 0) {
  const { size } = TIP,
    w = tipWidth(ctx, { binding }),
    shape = (top, height) => {
      ctx.beginPath();
      if (isRound(binding)) ctx.arc(0, top + size / 2 - 1, size / 2 - 1, 0, Math.PI * 2);
      else ctx.roundRect(-w / 2, top, w, height, 6);
    };
  ctx.save();
  ctx.translate(x, y - size / 2);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#0b1220';
  ctx.lineWidth = 3;
  shape(3, size - 3);
  ctx.stroke();
  ctx.fill();
  ctx.fillStyle = '#f6f8ff';
  shape(press * 2, size - 4);
  ctx.stroke();
  ctx.fill();
  ctx.fillStyle = '#141b2d';
  ctx.font = FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(binding.label, 0, press * 2 + size / 2 - 1.5);
  ctx.restore();
}

// Nothing to press yet: the lever of the partner, in the partner's color, inside a turning ring.
function drawWaiting(ctx, x, y, color, time) {
  const swing = reduced() ? -0.4 : Math.sin(time * 4) * 0.55,
    r = TIP.size / 2 + 3;
  ctx.save();
  ctx.translate(x, y - 3);
  ctx.fillStyle = '#0f1728f2';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.setLineDash([5, 4]);
  ctx.lineDashOffset = reduced() ? 0 : -time * 14;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-6, 7);
  ctx.lineTo(6, 7);
  ctx.stroke();
  ctx.translate(0, 6);
  ctx.rotate(swing);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -11);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, -12, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// hints: { player, binding, state?: 'waiting', at?: { x, y } }. With `at` the tip marks a spot in
// the world for a player who still has to walk there. `area` is the visible part of the world.
export function drawControlHints(ctx, stage, hints, { area, scaleFor = () => 1 } = {}) {
  let animation = animations.get(stage);
  if (!animation) {
    animation = { time: stage.time, entries: [] };
    animations.set(stage, animation);
  }
  const elapsed = Math.max(0, Math.min(0.05, stage.time - animation.time));
  animation.time = stage.time;
  animation.entries.forEach((entry) => (entry.visible = false));
  for (const { player, binding, state, at } of hints) {
    // Several objects in reach still take one press of the same button: one tip is enough.
    const key = [player.id, state ?? binding.label, at ? 'world' : 'head'].join();
    let entry = animation.entries.find((item) => item.key === key);
    if (!entry) animation.entries.push((entry = { key, id: player.id, opacity: 0 }));
    Object.assign(entry, { player, binding, state, at, visible: true });
  }
  for (const entry of animation.entries)
    entry.opacity = Math.max(
      0,
      Math.min(1, entry.opacity + elapsed / (entry.visible ? 0.14 : -0.12)),
    );
  animation.entries = animation.entries.filter((entry) => entry.visible || entry.opacity > 0);

  if (!animation.entries.length) return;

  const bounds = area ?? { x: 0, y: 0, w: ctx.canvas.width };
  const still = reduced();
  const groups = [];
  for (const entry of animation.entries) {
    if (!entry.opacity) continue;
    const { player, at } = entry;
    let group = groups.find((g) => g.id === entry.id && g.at === at);
    if (!group) {
      group = {
        id: entry.id,
        at,
        entries: [],
        w: -TIP.spacing,
        x: at ? at.x : player.x + player.w / 2,
        tip: at ? at.y : headTop(player, scaleFor(player)) - TIP.gap,
      };
      groups.push(group);
    }
    group.entries.push(entry);
    group.w += tipWidth(ctx, entry) + TIP.spacing;
  }
  // Players who stand together: slide both tips aside instead of drawing them on top of each other.
  const [a, b] = groups.filter((g) => !g.at).sort((g, h) => g.x - h.x || g.id - h.id);
  if (a && b && Math.abs(a.tip - b.tip) < TIP_HEIGHT) {
    const overlap = (a.w + b.w) / 2 + TIP.spacing - (b.x - a.x);
    if (overlap > 0) {
      a.x -= overlap / 2;
      b.x += overlap / 2;
    }
  }
  for (const group of groups) {
    const x = Math.max(
      bounds.x + group.w / 2 + 6,
      Math.min(bounds.x + bounds.w - group.w / 2 - 6, group.x),
    );
    const tip = Math.max(bounds.y + TIP_HEIGHT, group.tip);
    let left = x - group.w / 2;
    for (const entry of group.entries) {
      const w = tipWidth(ctx, entry),
        fade = entry.opacity * entry.opacity * (3 - 2 * entry.opacity),
        color = PLAYER_COLORS[entry.id],
        // A short tap once per 1.4 seconds: the key shows what to do without any text.
        beat = (stage.time % 1.4) / 0.3,
        press = still || beat > 1 ? 0 : Math.sin(beat * Math.PI);
      ctx.save();
      ctx.globalAlpha *= fade * (entry.at ? 0.8 : 1);
      ctx.translate(left + w / 2, tip + (still ? 0 : (1 - fade) * 5));
      const waiting = entry.state === 'waiting',
        accent = waiting ? PLAYER_COLORS[1 - entry.id] : color;
      ctx.fillStyle = accent;
      ctx.strokeStyle = '#0b1220';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-5, -TIP.pointer);
      ctx.lineTo(5, -TIP.pointer);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      const y = -TIP.pointer - TIP.size / 2;
      if (waiting) drawWaiting(ctx, 0, y, accent, stage.time);
      else drawKey(ctx, 0, y, entry.binding, color, press);
      ctx.restore();
      left += w + TIP.spacing;
    }
  }
}
