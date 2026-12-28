import { gateSounds } from '../../../shared/gate/gateAudio.js';
import { rect } from '../foundationLayout.js';

export const SAW_BAR = { radius: 20, hits: 2 };
// A rod with round saw blades that rolls through a groove in the floor, as in Level 5.
// Low enough to jump over; the staff can break it.
export class SawBar {
  hits = 0;
  brokenAt = null;
  hitAt = -Infinity;
  turns = 0;
  // Held still by the ray of the gauntlet.
  held = false;
  constructor({ from, to, floor, speed, x = from }) {
    Object.assign(this, { from, to, floor, speed, x, dir: x === from ? 1 : -1 });
  }
  get y() {
    return this.floor - 9;
  }
  get target() {
    const r = SAW_BAR.radius;
    return {
      ...rect(this.x - r, this.floor - 32, r * 2, 32),
      vx: this.held ? 0 : this.dir * this.speed,
    };
  }
  update(dt) {
    if (this.brokenAt !== null || this.held) return;
    this.x += this.dir * this.speed * dt;
    if (this.dir > 0 ? this.x < this.to : this.x > this.from) return;
    this.x = this.dir > 0 ? this.to : this.from;
    this.dir *= -1;
    this.turns++;
  }
  hit(time) {
    this.hits++;
    this.hitAt = time;
    gateSounds.stone(0.15);
    if (this.hits >= SAW_BAR.hits) this.brokenAt = time;
  }
  touches(p) {
    if (this.brokenAt !== null) return false;
    const dx = this.x - Math.max(p.x, Math.min(this.x, p.x + p.w)),
      dy = this.y - Math.max(p.y, Math.min(this.y, p.y + p.h));
    return Math.hypot(dx, dy) < SAW_BAR.radius - 3;
  }
}
