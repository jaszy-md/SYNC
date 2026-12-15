import { SOLAR } from './stage03Layout.js';
import { overlaps } from '../../core/physics/collision.js';

// Every dangerous phase has a visible warning phase. Pure geometry is also
// consumed by the renderer so the displayed stone and damage hitbox agree.
export function trapState(time, solar) {
  if (solar.done) return { spikes: false, warning: false, stone: null, stoneWarning: false };
  const flare = solar.flareUntil - time;
  const cycle = time % 4.8;
  const safe = (solar.focused || solar.wardUntil > time) && flare <= 0;
  const spikePhase = time % 4;
  const stoneWarning = !safe && solar.shutterOpen && cycle >= 2.8 && cycle < 3.6;
  let stone = null;
  if (!safe && solar.shutterOpen && cycle >= 3.6 && cycle < 4.6) {
    const drop = Math.min(1, (cycle - 3.6) / 0.28);
    stone = { x: 508, y: 160 + drop * 355, w: 54, h: 65 };
  }
  return {
    spikes: !safe && (flare > 0 ? flare < 0.7 : spikePhase >= 3.1),
    warning: !safe && (flare >= 0.7 || (spikePhase >= 2.4 && spikePhase < 3.1)),
    stone,
    stoneWarning,
    saw: { x: 750, y: safe ? 110 : 180 + Math.sin(time * 1.6) * 70, r: 28 },
    block: safe ? null : { x: 897, y: 140 + Math.sin(time * 1.3) * 45, w: 38, h: 38 },
  };
}
export const gallerySaw = (time, park = false) => ({
  x: 730,
  y: park ? 200 : 250 + Math.sin(time * 1.4) * 70,
  r: 29,
});
const touchesSaw = (p, s) =>
  Math.hypot(
    s.x - Math.max(p.x, Math.min(s.x, p.x + p.w)),
    s.y - Math.max(p.y, Math.min(s.y, p.y + p.h)),
  ) <
  s.r - 3;
export function checkTraps(stage) {
  if (stage.room === 'counterweight') {
    const saw = gallerySaw(
      stage.time,
      stage.counterweight.done || (stage.counterweight.remote && stage.counterweight.held),
    );
    for (const p of stage.players) if (touchesSaw(p, saw) && stage.hurt(p.id)) return true;
    return;
  }
  if (stage.room !== 'solar') return;
  const traps = trapState(stage.time, stage.solar);
  for (const p of stage.players) {
    if (
      (traps.spikes && overlaps(p, SOLAR.spikes)) ||
      (traps.stone && overlaps(p, traps.stone)) ||
      (traps.saw && touchesSaw(p, traps.saw)) ||
      (traps.block && overlaps(p, traps.block))
    ) {
      if (stage.hurt(p.id)) return true;
    }
  }
}
