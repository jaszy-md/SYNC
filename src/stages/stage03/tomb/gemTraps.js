import { gateSounds } from '../../../shared/gate/gateAudio.js';
import { SawBar } from './sawBar.js';
import { FallingStones, ScarabSwarm } from './trapHazards.js';
import { CHAMBER as C, LEFT, RIGHT } from './tombLayout.js';

// Every wrong gem wakes its own attack. From the second mistake on the ceiling comes down
// as well. Afterwards the chest opens again.
export const WARNING = 1.3;
export const TRAPS = {
  ruby: { time: 9, text: 'Het bloed wil dansen. Springen maar!' },
  sapphire: { time: 7.4, text: 'Te droog hier? De Nijl komt twee keer langs.' },
  amber: { time: 7.6, text: 'De zon prikt vandaag. Van onderen.' },
  amethyst: { time: 9, text: 'Welterusten. Let op wat er uit het plafond valt.' },
  emerald: { time: 9, text: 'De scarabeeën komen! En links is nu rechts.' },
};
export const SPIKES = { width: 96, first: 1.1, cycle: 1.6, warn: 0.95 };
const WAVE_SPEED = 560,
  WAVES = [
    { at: 0.7, dir: 1 },
    { at: 4.2, dir: -1 },
  ];
export const MIDDLE = (LEFT + RIGHT) / 2;

export class GemTraps {
  kind = null;
  t = 0;
  bar = null;
  swarm = null;
  stones = new FallingStones();
  mistakes = 0;
  start(kind) {
    this.kind = kind;
    this.mistakes++;
    // Below zero is the warning: the room shakes, but nothing hurts yet.
    this.t = -WARNING;
    this.stones = new FallingStones();
    this.swarm = kind === 'emerald' ? new ScarabSwarm(this.heavy ? 11 : 8) : null;
    this.soaked = [];
    this.swapped = false;
    this.bar =
      kind === 'ruby'
        ? new SawBar({ from: LEFT + 24, to: RIGHT - 24, floor: C.floor, speed: 330 })
        : null;
    gateSounds.stone(WARNING);
  }
  stop() {
    this.kind = null;
    this.bar = null;
    this.swarm = null;
    this.stones = new FallingStones();
  }
  get heavy() {
    return this.mistakes > 1;
  }
  get warning() {
    return this.active && this.t < 0;
  }
  get shake() {
    if (!this.active) return 0;
    return this.warning ? 5 : this.heavy ? 1.5 : 0;
  }
  // Seconds between two stones from the ceiling; 0 means none.
  get stoneEvery() {
    if (this.kind === 'amethyst') return this.heavy ? 0.75 : 1.1;
    return this.heavy ? 1.5 : 0;
  }
  get active() {
    return this.kind !== null;
  }
  // The wave of this moment. `x` is its front, measured from the wall it came from.
  get wave() {
    const now = this.kind === 'sapphire' && WAVES.findLast((w) => this.t > w.at);
    return now ? { ...now, x: LEFT + (this.t - now.at) * WAVE_SPEED } : null;
  }
  // Spike blocks come up in turn: first the even ones, then the odd ones.
  spikes(index) {
    const t = this.t - SPIKES.first;
    if (this.kind !== 'amber' || t < 0) return { warn: false, up: 0 };
    const cycle = Math.floor(t / SPIKES.cycle),
      phase = t % SPIKES.cycle;
    if (cycle > 3 || cycle % 2 !== index % 2) return { warn: false, up: 0 };
    const up = Math.min(1, (phase - SPIKES.warn) / 0.08, (SPIKES.cycle - phase) / 0.12);
    return { warn: phase < SPIKES.warn, up: Math.max(0, up) };
  }
  inputs(inputs) {
    if (this.kind !== 'emerald' || this.warning) return inputs;
    return inputs.map((a) => ({ ...a, move: -(a.move ?? 0) }));
  }
  update(dt, s, hurt) {
    if (!this.kind) return;
    this.t += dt;
    if (this.warning) return;
    if (this.t >= TRAPS[this.kind].time) {
      this.stop();
      return;
    }
    const onFloor = (p) => p.y + p.h > C.floor - 24;
    if (this.kind === 'ruby' && this.t > 1) {
      this.bar.update(dt);
      for (const p of s.players) if (this.bar?.touches(p)) hurt(p.id, this.bar.x);
      if (this.bar && this.bar.brokenAt !== null && s.time - this.bar.brokenAt > 1) {
        this.stop();
        return;
      }
    }
    const { wave } = this;
    if (wave && wave.x < RIGHT + 160)
      for (const p of s.players) {
        // Swept off their feet towards the far wall; the ledges stay dry.
        const mirror = (x) => (wave.dir > 0 ? x : MIDDLE * 2 - x - p.w);
        if (p.y + p.h < C.floor - 70 || mirror(p.x) > wave.x) continue;
        const key = wave.dir * (p.id + 1);
        if (!this.soaked.includes(key)) {
          this.soaked.push(key);
          if (hurt(p.id, p.x - wave.dir * 40)) return;
        }
        Object.assign(p, {
          x: mirror(Math.min(RIGHT - p.w - 4 - (p.id ? 0 : 34), wave.x)),
          // On the ground again, so the push of the hit must not keep the controls locked.
          swingMomentum: 0,
          swingControlTime: 0,
          y: C.floor - p.h,
          vx: 0,
          vy: 0,
          grounded: true,
        });
      }
    if (this.kind === 'amber')
      for (const p of s.players) {
        const i = Math.floor((p.x + p.w / 2 - LEFT) / SPIKES.width);
        if (onFloor(p) && this.spikes(i).up > 0.6) hurt(p.id, p.x + p.w / 2);
        if (!this.active) return;
      }
    if (this.kind === 'amethyst' && !this.swapped && this.t > 0.9) {
      this.swapped = true;
      const [a, b] = s.players,
        old = { x: a.x, y: a.y };
      Object.assign(a, { x: b.x, y: b.y, vy: 0 });
      Object.assign(b, { ...old, vy: 0 });
      s.capturePreviousFrame();
      gateSounds.magic();
    }
    this.swarm?.update(dt, s, hurt, this.t);
    if (!this.active) return;
    const last = TRAPS[this.kind].time - 1.8;
    this.stones.update(dt, s, hurt, { t: this.t, every: this.stoneEvery, until: last });
  }
}
