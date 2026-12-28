import { gateSounds } from '../../../shared/gate/gateAudio.js';
import { gauntletHand } from './gauntletView.js';

const REACH = 190,
  GROW = 900,
  SMASH_EVERY = 0.22;
// The blue ray of the gauntlet while its button is held: it smashes pots and holds a rolling
// saw still. Under a hanging stone the ray points up instead (see RiddleWall).
export class GauntletBeam {
  length = 0;
  nextAt = 0;
  update(dt, s, holder, held, { pots, bar, onBreak }) {
    if (bar) bar.held = false;
    if (!holder || !held) {
      this.length = 0;
      return;
    }
    if (this.length === 0) gateSounds.magic();
    this.length = Math.min(REACH, this.length + GROW * dt);
    holder.shootPoseMs = 120;
    const hand = gauntletHand(holder),
      x = holder.facing > 0 ? hand.x : hand.x - this.length;
    const hits = (r) =>
      r.x < x + this.length && r.x + r.w > x && r.y < hand.y + 8 && r.y + r.h > hand.y - 8;
    if (bar && bar.brokenAt === null && hits(bar.target)) bar.held = true;
    if (s.time < this.nextAt) return;
    const pot = pots
      .filter(hits)
      .sort((a, b) => Math.abs(a.middle - hand.x) - Math.abs(b.middle - hand.x))[0];
    if (!pot) return;
    this.nextAt = s.time + SMASH_EVERY;
    onBreak(pot);
  }
}
