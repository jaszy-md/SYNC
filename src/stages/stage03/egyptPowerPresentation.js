import { getPlayerSpriteBounds } from '../../entities/player/playerRenderer.js';
import { drawSpeechBubble } from '../../ui/components/speechBubble.js';
import { tipLift } from '../../ui/controlHints.js';
import { EGYPT_RECEPTION_END } from './egyptEnergy.js';

export function strengthScale(s, id) {
  if (id !== 1 || !s.powers.granted) return 1;
  const age = s.time - (s.energy.grantedAt ?? s.time);
  if (age <= 0) return 1;
  if (s.motion?.matches) return 1.12;
  const t = Math.min(1, age / 1.1);
  return 1 + 0.12 * t + Math.sin(t * Math.PI) * 0.06;
}
export function applyStrengthPresentation(ctx, s, p) {
  const scale = strengthScale(s, p.id);
  if (scale === 1) return;
  const x = p.x + p.w / 2,
    y = p.y + p.h;
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(-x, -y);
}
export function characterSpeechAnchor(s, p) {
  const b = getPlayerSpriteBounds(p, 'idle'),
    scale = strengthScale(s, p.id);
  return { x: p.x, y: p.y + p.h - b.h * scale, w: p.w, h: b.h * scale };
}
export function drawPowerReception(ctx, s, frame) {
  if (!s.energy.receptionActive) return;
  const age = s.time - s.energy.grantedAt;
  const opacity = Math.min(1, age / 0.25, (EGYPT_RECEPTION_END - s.energy.elapsed) / 0.4);
  // Both speak at once and may walk through each other: keep the two bubbles side by side.
  const anchors = frame.players.map((p) => frame.camera.point(characterSpeechAnchor(s, p)));
  const centers = anchors.map((r) => r.x + r.w / 2);
  const left = centers[0] <= centers[1] ? 0 : 1,
    middle = Math.max(180, Math.min(1020, (centers[0] + centers[1]) / 2)),
    apart = Math.abs(centers[0] - centers[1]) < 180;
  for (const p of frame.players) {
    drawSpeechBubble(
      ctx,
      { ...anchors[p.id], y: anchors[p.id].y - tipLift(s, p.id) },
      s.powers.definitions[p.id].receptionLine,
      Math.max(0, opacity),
      { width: 1200, height: 660 },
      { pointer: true, center: apart ? middle + (p.id === left ? -90 : 90) : undefined },
    );
  }
}
