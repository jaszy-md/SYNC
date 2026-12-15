import { SOLAR as S } from './stage03Layout.js';
import { overlaps } from '../../core/physics/collision.js';
export class PyramidTraps {
  constructor() {
    this.saws = [
      { id: 0, x: 790, y: 1340, axis: 'y', base: 1340, range: 90, r: 33, frozenUntil: 0 },
      { id: 1, x: 285, y: 2020, axis: 'x', base: 285, range: 70, r: 30, frozenUntil: 0 },
    ];
    this.crumble = new Map();
  }
  update(dt, s) {
    const b = s.players[1];
    if (s.currentInputs?.[1]?.interactHeld && Math.hypot(b.x - 875, b.y - 1220) < 220)
      this.wallHeldUntil = s.time + 1.5;
    this.wall = {
      x: 875 + Math.sin(s.time) * 30,
      y: s.time < (this.wallHeldUntil ?? 0) ? 1160 : 1220,
      w: 30,
      h: 48,
    };
    const ph = s.time % 5;
    this.stone =
      ph > 3.5 && ph < 4.4
        ? { x: 520, y: 1300 + Math.min(1, (ph - 3.5) / 0.4) * 340, w: 42, h: 40 }
        : null;
    for (const saw of this.saws)
      if (s.time >= saw.frozenUntil)
        saw[saw.axis] = saw.base + Math.sin(s.time * 1.1 + saw.id) * saw.range;
    const tile = s.solids.find((t) => t.x === 300 && t.y === 1560);
    if (tile) {
      const touch = s.players.some(
        (p) =>
          p.grounded &&
          p.x >= tile.x - 20 &&
          p.x < tile.x + tile.w &&
          Math.abs(p.y + p.h - tile.y) < 2,
      );
      let state = this.crumble.get('300:1560');
      if (!state) {
        state = { hold: 0, openUntil: 0 };
        this.crumble.set('300:1560', state);
      }
      state.hold = touch ? state.hold + dt : 0;
      if (state.hold > 1.3) {
        state.openUntil = s.time + 3;
        state.hold = 0;
      }
    }
    this.time = s.time;
  }
  isOpen(r) {
    const t = this.crumble.get(r.x + ':' + r.y);
    return !!t && t.openUntil > this.time;
  }
  freeze(id, s) {
    const saw = this.saws[id];
    saw.frozenUntil = s.time + 7;
    s.say(0, 'Seven seconds! The blade is still dangerous.');
  }
  targets() {
    return this.saws.map((b) => ({
      x: b.x - b.r,
      y: b.y - b.r,
      w: b.r * 2,
      h: b.r * 2,
      kind: 'saw',
      index: b.id,
    }));
  }
}
export function checkTraps(s) {
  for (const p of s.players) {
    for (const b of s.floors.saws) {
      const dx = b.x - Math.max(p.x, Math.min(b.x, p.x + p.w)),
        dy = b.y - Math.max(p.y, Math.min(b.y, p.y + p.h));
      if (Math.hypot(dx, dy) < b.r - 3 && s.hurt(p.id)) return true;
    }
    if (
      !s.solar.done &&
      !s.solar.anchor &&
      s.staff.owner !== null &&
      s.time > (s.solar.wardUntil ?? 0) &&
      s.time % 4 > 3.1 &&
      overlaps(p, S.spikes) &&
      s.hurt(p.id)
    )
      return true;
    const phase = s.time % 5;
    if (phase > 3.5 && phase < 4.4) {
      const stone = { x: 520, y: 1300 + Math.min(1, (phase - 3.5) / 0.4) * 340, w: 42, h: 40 };
      if (overlaps(p, stone) && s.hurt(p.id)) return true;
    }
    const wall = s.floors.wall ?? { x: 875, y: 1220, w: 30, h: 48 };
    if (overlaps(p, wall) && s.hurt(p.id)) return true;
  }
  return false;
}
