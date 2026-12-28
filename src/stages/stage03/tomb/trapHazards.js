import { overlaps } from '../../../core/physics/collision.js';
import { gameplayAudio } from '../../../core/audio.js';
import { gateSounds } from '../../../shared/gate/gateAudio.js';
import { rect } from '../foundationLayout.js';
import { CHAMBER as C, LEFT, RIGHT } from './tombLayout.js';

export const STONE = { w: 46, h: 40, warn: 0.95 };
const CEILING = C.camera - 380,
  GRAVITY = 1700;
// Blocks from the ceiling, each above the spot where a player stands. The cracks and the
// light on the floor come first, so walking on is always enough.
export class FallingStones {
  all = [];
  nextAt = 0;
  turn = 0;
  update(dt, s, hurt, { t, every, until }) {
    if (every && t >= this.nextAt && t < until) {
      this.nextAt = t + every;
      const p = s.players[this.turn++ % 2];
      const x = Math.max(LEFT + 30, Math.min(RIGHT - 30, p.x + p.w / 2));
      this.all.push({ x, age: 0, y: CEILING, brokenAt: null });
      gateSounds.dig();
    }
    for (const stone of this.all) {
      const before = stone.age;
      stone.age += dt;
      if (stone.brokenAt !== null || stone.age < STONE.warn) continue;
      const fall = stone.age - STONE.warn;
      if (before < STONE.warn) gateSounds.stone(0.35);
      stone.y = CEILING + (GRAVITY / 2) * fall * fall;
      const r = rect(stone.x - STONE.w / 2, stone.y, STONE.w, STONE.h);
      for (const p of s.players) if (overlaps(p, r) && hurt(p.id, stone.x)) return;
      if (stone.y + STONE.h < C.floor) continue;
      stone.y = C.floor - STONE.h;
      stone.brokenAt = stone.age;
      gameplayAudio.play('pot');
    }
    this.all = this.all.filter((r) => r.brokenAt === null || r.age - r.brokenAt < 0.7);
  }
}

const SCARAB = { w: 34, h: 20, every: 0.7, speed: 185 };
// They run in from both walls. The staff, the ray of the gauntlet or a jump gets rid of them.
export class ScarabSwarm {
  all = [];
  count = 0;
  constructor(total) {
    this.total = total;
  }
  update(dt, s, hurt, t) {
    if (this.count < this.total && t >= this.count * SCARAB.every) {
      const dir = this.count % 2 ? -1 : 1;
      this.count++;
      const x = dir > 0 ? LEFT + 4 : RIGHT - SCARAB.w - 4;
      this.all.push({ ...rect(x, C.floor - SCARAB.h, SCARAB.w, SCARAB.h), dir, brokenAt: null });
      gateSounds.dig();
    }
    for (const b of this.alive) {
      b.x += b.dir * SCARAB.speed * dt;
      b.vx = b.dir * SCARAB.speed;
      b.middle = b.x + b.w / 2;
      const p = s.players.find((q) => overlaps(q, b));
      if (p) {
        const from = b.middle;
        this.squash(b, s.time);
        if (hurt(p.id, from)) return;
      }
    }
    this.all = this.all.filter(
      (b) =>
        (b.brokenAt === null || s.time - b.brokenAt < 0.5) && b.x > LEFT - 40 && b.x < RIGHT + 40,
    );
  }
  get alive() {
    return this.all.filter((b) => b.brokenAt === null);
  }
  squash(b, time) {
    b.brokenAt = time;
    gateSounds.dig();
  }
}
