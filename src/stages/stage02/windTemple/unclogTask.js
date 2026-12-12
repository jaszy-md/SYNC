import { AGILITY, STRENGTH } from '../powers/ancientEnergy.js';

// Co-op window "Afzuigschacht ontstoppen". Unlike the plank workbench (one player, cursor)
// both players act at once with their normal controls: Strength pumps pressure into the
// facility pipe, the shrunk Agility crawls through it and wrenches the clogs loose, which
// only works while the pressure needle sits in the green zone.
export const UNCLOG = {
  // Pipe route in window coordinates (960 x 480, same frame as the plank workbench).
  path: [
    [96, 330],
    [330, 330],
    [330, 170],
    [640, 170],
    [640, 300],
    [868, 300],
  ],
  clogs: [
    { s: 200, kind: 'roots' },
    { s: 560, kind: 'mud' },
    { s: 860, kind: 'flap' },
  ],
  green: [0.5, 0.9],
  pump: 0.13,
  decay: 0.1,
  loosen: 0.55,
  crawl: 170,
  reach: 20,
  overloadTime: 1.1,
  closeHold: 1,
};

const segments = UNCLOG.path.slice(1).map((p, i) => {
  const [ax, ay] = UNCLOG.path[i];
  return { ax, ay, bx: p[0], by: p[1], length: Math.hypot(p[0] - ax, p[1] - ay) };
});
export const PATH_LENGTH = segments.reduce((sum, seg) => sum + seg.length, 0);

export function pointAt(s) {
  let left = Math.max(0, Math.min(PATH_LENGTH, s));
  for (const seg of segments) {
    if (left <= seg.length) {
      const t = left / seg.length;
      return { x: seg.ax + (seg.bx - seg.ax) * t, y: seg.ay + (seg.by - seg.ay) * t };
    }
    left -= seg.length;
  }
  return { x: segments.at(-1).bx, y: segments.at(-1).by };
}

export class UnclogTask {
  constructor() {
    this.visible = false;
    this.done = false;
    this.age = 0;
    this.pressure = 0;
    this.pumpAt = -Infinity;
    this.overloadAt = -Infinity;
    this.crawler = 0;
    this.facing = 1;
    this.clogs = UNCLOG.clogs.map((clog) => ({ ...clog, progress: 0, cleared: false }));
    this.held = 0;
    this.closing = 0;
    this.debris = [];
    this.needsPressure = false;
  }

  get busy() {
    return this.visible;
  }

  get inGreen() {
    const [low, high] = UNCLOG.green;
    return this.pressure >= low && this.pressure <= high;
  }

  get allCleared() {
    return this.clogs.every((clog) => clog.cleared);
  }

  // The nearest uncleared clog in front of the crawler blocks the pipe.
  get blocker() {
    return this.clogs.find((clog) => !clog.cleared) ?? null;
  }

  open() {
    if (this.done || this.visible) return false;
    this.visible = true;
    this.age = 0;
    this.closing = 0;
    return true;
  }

  // Returns 'done' once the pipe is clear and Agility has crawled back out of the hatch.
  update(dt, inputs, stage) {
    if (!this.visible) return null;
    this.age += dt;
    const agile = inputs[AGILITY] ?? {};
    const strong = inputs[STRENGTH] ?? {};
    // Either player holds down to step out; progress stays.
    this.closing = agile.crouch || strong.crouch ? this.closing + dt : 0;
    if (this.closing >= UNCLOG.closeHold) {
      this.visible = false;
      return 'closed';
    }
    const overloaded = this.age - this.overloadAt < UNCLOG.overloadTime;
    if (strong.interact && !overloaded) {
      this.pressure += UNCLOG.pump;
      this.pumpAt = this.age;
      stage?.sounds?.stone?.(0.08);
      if (this.pressure > 1) {
        // Too much: the relief valve blows and the pressure is gone.
        this.pressure = 0;
        this.overloadAt = this.age;
        stage?.say?.(STRENGTH, 'Oeps, te hard gepompt!', { cooldown: 4 });
      }
    }
    this.pressure = Math.max(0, this.pressure - UNCLOG.decay * dt);
    const blocker = this.blocker;
    const limit = blocker ? blocker.s - UNCLOG.reach + 4 : Infinity;
    const move = Math.sign(agile.move ?? 0);
    if (move) this.facing = move;
    this.crawler = Math.max(0, Math.min(limit, this.crawler + move * UNCLOG.crawl * dt));
    this.needsPressure = false;
    if (blocker && Math.abs(blocker.s - this.crawler) <= UNCLOG.reach && agile.interactHeld) {
      if (this.inGreen) blocker.progress = Math.min(1, blocker.progress + UNCLOG.loosen * dt);
      else this.needsPressure = true;
      if (blocker.progress >= 1) {
        blocker.cleared = true;
        this.pressure = Math.max(0, this.pressure - 0.3);
        const at = pointAt(blocker.s);
        for (let i = 0; i < 12; i++)
          this.debris.push({
            ...at,
            vx: 80 + i * 14,
            vy: (i % 5) * 18 - 36,
            at: this.age,
            kind: blocker.kind,
          });
        stage?.sounds?.stone?.(0.4);
      }
    }
    this.debris = this.debris.filter((piece) => this.age - piece.at < 1.2);
    if (this.allCleared && this.crawler <= 12) {
      this.visible = false;
      this.done = true;
      return 'done';
    }
    return null;
  }
}
