import { SOLAR } from './stage03Layout.js';
import { overlaps } from '../../core/physics/collision.js';

// Every dangerous phase has a visible warning phase. Pure geometry is also
// consumed by the renderer so the displayed stone and damage hitbox agree.
export function trapState(time, solar) {
  if (solar.done) return { spikes: false, warning: false, stone: null, stoneWarning: false };
  const flare = solar.flareUntil - time;
  const cycle = time % 4.8;
  const safe = solar.focused && flare <= 0;
  const spikePhase = time % 4;
  const stoneWarning = solar.shutterOpen && cycle >= 2.8 && cycle < 3.6;
  let stone = null;
  if (solar.shutterOpen && cycle >= 3.6 && cycle < 4.6) {
    const drop = Math.min(1, (cycle - 3.6) / 0.28);
    stone = { x: 508, y: 160 + drop * 355, w: 54, h: 65 };
  }
  return {
    spikes: !safe && (flare > 0 ? flare < 0.7 : spikePhase >= 3.1),
    warning: !safe && (flare >= 0.7 || (spikePhase >= 2.4 && spikePhase < 3.1)),
    stone,
    stoneWarning,
  };
}
export function checkTraps(stage) {
  if (stage.room !== 'solar') return;
  const traps = trapState(stage.time, stage.solar);
  for (const p of stage.players) {
    if (
      (traps.spikes && overlaps(p, { ...SOLAR.spikes, y: 558, h: 22 })) ||
      (traps.stone && overlaps(p, traps.stone))
    ) {
      if (stage.hurt(p.id)) return;
    }
  }
}
