import { gateSounds } from '../../../shared/gate/gateAudio.js';
import { CHAMBER as C } from './tombLayout.js';

export const CHEST_TIMES = { rise: 0.7, open: 1.2, shut: 1.6 };

export class GemChest {
  state = 'hidden';
  t = 0;
  constructor(wall) {
    this.wall = wall;
  }
  go(state) {
    this.state = state;
    this.t = 0;
  }
  appear() {
    if (this.state !== 'hidden') return;
    this.go('rise');
    gateSounds.stone(CHEST_TIMES.rise);
  }
  get solved() {
    return this.state === 'solved';
  }
  // 0 = inside the closed chest, 1 = floating at its place.
  get spread() {
    if (this.state === 'open') return Math.min(1, this.t / CHEST_TIMES.open);
    if (this.state === 'shut') return Math.max(0, 1 - this.t / 0.35);
    return this.solved ? 1 : 0;
  }
  near(p) {
    if (this.state !== 'open' || this.spread < 1 || !p.grounded) return null;
    // From the floor, or from the low ledge under the gems.
    if (p.y + p.h < C.ledges[0].y - 3) return null;
    const index = C.gems.findIndex((x) => Math.abs(p.x + p.w / 2 - x) < 46);
    return index < 0 || this.wall.out[index] ? null : index;
  }
  gemRect(index) {
    return { x: C.gems[index] - 16, y: C.gemY - 16, w: 32, h: 32 };
  }
  update(dt, s, inputs, { busy, onRight, onWrong, onAlone }) {
    this.t += dt;
    if (this.state === 'rise' && this.t >= CHEST_TIMES.rise) this.go('open');
    else if (this.state === 'shut' && this.t >= CHEST_TIMES.shut && !busy) this.go('open');
    if (this.state !== 'open') return;
    const near = s.players.map((p) => this.near(p));
    const chooser = s.players.find((p) => inputs[p.id]?.interact && near[p.id] !== null);
    if (!chooser) return;
    // The choice belongs to both: they stand at the same gem.
    if (near[0] !== near[1]) {
      onAlone(chooser.id);
      return;
    }
    const index = near[0];
    if (index === this.wall.truth) {
      this.go('solved');
      onRight(this.gemRect(index));
    } else {
      // The riddle stays the same, with one stone less to doubt about.
      this.wall.out[index] = true;
      this.go('shut');
      gateSounds.stone(0.4);
      onWrong(this.wall.order[index]);
    }
  }
}
