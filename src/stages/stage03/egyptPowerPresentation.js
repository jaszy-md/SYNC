import { getPlayerSpriteBounds } from '../../entities/player/playerRenderer.js';
import { drawSpeechBubble } from '../../ui/components/speechBubble.js';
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
  for (const p of frame.players) {
    drawSpeechBubble(
      ctx,
      frame.camera.point(characterSpeechAnchor(s, p)),
      s.powers.definitions[p.id].receptionLine,
      Math.max(0, opacity),
      { width: 1200, height: 660 },
      { pointer: true },
    );
  }
}
