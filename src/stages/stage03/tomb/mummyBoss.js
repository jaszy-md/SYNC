import { overlaps } from '../../../core/physics/collision.js';
import { gateSounds } from '../../../shared/gate/gateAudio.js';
import { CHAMBER as C, LEFT, RIGHT } from './tombLayout.js';

export const MUMMY = { height: 140, headLine: 129, halfBody: 30, bodyTop: 116 };
export const HITS_PER_ROUND = 2;
// Every round he is faster and his wrappings stay open for less time.
export const ROUNDS = [
  { speed: 50, throwEvery: 4.4, throwSpeed: 240, open: 4.4 },
  { speed: 62, throwEvery: 3.8, throwSpeed: 280, open: 4.1 },
  { speed: 74, throwEvery: 3.2, throwSpeed: 320, open: 3.8 },
];
export const MAX_HEALTH = ROUNDS.length * HITS_PER_ROUND;
export const TIMES = { wait: 0.8, lid: 1.9, step: 1.1, windUp: 0.7, roar: 1, defeat: 2.4 };

// A blocked shot still makes him stagger: he stands still and hurts nobody, so the staff
// carrier sets up the jump. The rest keeps him from being pinned down.
export const STAGGER = { time: 1, rest: 1.6 };

// Wrappings stop every shot. Only the partner of the staff carrier can open them, by
// landing on his head; then the staff can hit. So neither player wins this alone.
export class MummyBoss {
  constructor() {
    this.health = MAX_HEALTH;
    this.state = 'sealed';
    this.t = 0;
    this.lid = 0;
    this.toFight();
  }
  toFight() {
    Object.assign(this, { x: C.coffin.x, facing: 1, walked: 0, target: 0, retarget: 0 });
    this.throwIn = 2.2;
    this.wraps = [];
    this.hitAt = this.blockAt = this.stompAt = -Infinity;
    this.staggerAt = -Infinity;
    this.blocked = 0;
  }
  // After a defeat of the players: whole again, but the coffin is already open.
  restart() {
    this.health = MAX_HEALTH;
    this.lid = 1;
    this.toFight();
    this.go('step');
  }
  go(state) {
    this.state = state;
    this.t = 0;
  }
  get round() {
    return Math.min(ROUNDS.length - 1, Math.floor((MAX_HEALTH - this.health) / HITS_PER_ROUND));
  }
  get fighting() {
    return ['walk', 'windUp', 'open', 'roar'].includes(this.state);
  }
  get gone() {
    return this.state === 'gone';
  }
  get body() {
    return {
      x: this.x - MUMMY.halfBody,
      y: C.floor - MUMMY.bodyTop,
      w: MUMMY.halfBody * 2,
      h: MUMMY.bodyTop,
    };
  }
  get targets() {
    return this.fighting ? [this.body] : [];
  }
  hit(time) {
    if (this.state !== 'open') {
      this.blockAt = time;
      this.blocked++;
      if (
        ['walk', 'windUp'].includes(this.state) &&
        time - this.staggerAt > STAGGER.time + STAGGER.rest
      ) {
        this.staggerAt = time;
        this.go('walk');
      }
      return false;
    }
    this.health--;
    this.hitAt = time;
    gateSounds.stone(0.15);
    if (this.health <= 0) {
      this.wraps = [];
      this.go('defeat');
      gateSounds.stone(1.6);
    } else if (this.health % HITS_PER_ROUND === 0) this.go('roar');
    return true;
  }
  staggered(time) {
    return this.state === 'walk' && time - this.staggerAt < STAGGER.time;
  }
  stomp(p, dt) {
    const feet = p.y + p.h,
      line = C.floor - MUMMY.headLine;
    return (
      p.vy > 0 &&
      feet >= line &&
      feet - p.vy * dt <= line + 14 &&
      Math.abs(p.x + p.w / 2 - this.x) < 58
    );
  }
  update(dt, s, { staffOwner, hurt }) {
    this.t += dt;
    if (this.state === 'sealed') {
      if (this.t >= TIMES.wait) {
        this.go('lid');
        gateSounds.stone(TIMES.lid);
      }
      return;
    }
    if (this.state === 'lid') {
      this.lid = Math.min(1, this.t / TIMES.lid);
      if (this.lid === 1) this.go('step');
      return;
    }
    if (this.state === 'step') {
      this.facing = Math.sign(s.players[this.target].x + 14 - this.x) || 1;
      if (this.t >= TIMES.step) this.go('walk');
      return;
    }
    if (this.state === 'defeat') {
      if (this.t >= TIMES.defeat) this.go('gone');
      return;
    }
    if (this.gone) return;
    const pace = ROUNDS[this.round];
    this.fight(dt, s, pace);
    const available = s.players.filter((p) => !s.respawns[p.id]?.active);
    for (const p of available) {
      if (this.stomp(p, dt)) {
        // Always bounce off, also when his wrappings do not give way.
        p.y = C.floor - MUMMY.headLine - p.h;
        p.vy = -430;
        p.grounded = false;
        if (p.id !== staffOwner && ['walk', 'windUp'].includes(this.state)) {
          this.go('open');
          this.stompAt = s.time;
          this.blocked = 0;
          gateSounds.stone(0.3);
        } else this.blockAt = s.time;
      } else if (
        ['walk', 'windUp'].includes(this.state) &&
        !this.staggered(s.time) &&
        overlaps(p, this.body)
      )
        hurt(p.id, this.x);
    }
    this.wraps = this.wraps.filter((w) => {
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.life -= dt;
      const struck = available.find((p) => overlaps(p, w));
      if (struck) {
        hurt(struck.id, w.x + w.w / 2 - Math.sign(w.vx) * 40);
        return false;
      }
      return w.life > 0 && w.y + w.h < C.floor && w.x > LEFT && w.x < RIGHT;
    });
  }
  fight(dt, s, pace) {
    if (this.state === 'open') {
      if (this.t >= pace.open) this.go('walk');
      return;
    }
    if (this.state === 'roar') {
      if (this.t >= TIMES.roar) this.go('walk');
      return;
    }
    if (this.staggered(s.time)) return;
    const target = s.players[this.target],
      dx = target.x + target.w / 2 - this.x;
    if (Math.abs(dx) > 6) this.facing = Math.sign(dx);
    if (this.state === 'windUp') {
      if (this.t < TIMES.windUp) return;
      this.throwWrap(target, pace.throwSpeed);
      this.throwIn = pace.throwEvery;
      this.go('walk');
      return;
    }
    // He keeps switching, so nobody can wait safely on a ledge.
    this.retarget += dt;
    if (this.retarget > 4) {
      this.retarget = 0;
      this.target = 1 - this.target;
    }
    if (Math.abs(dx) > 6) {
      const step = Math.sign(dx) * pace.speed * dt;
      this.x = Math.max(LEFT + 70, Math.min(RIGHT - 70, this.x + step));
      this.walked += Math.abs(step);
    }
    this.throwIn -= dt;
    if (this.throwIn <= 0) this.go('windUp');
  }
  throwWrap(target, speed) {
    const x = this.x + this.facing * 44,
      y = C.floor - 78;
    const dx = target.x + target.w / 2 - x,
      dy = target.y + target.h / 2 - y,
      length = Math.hypot(dx, dy) || 1;
    this.wraps.push({
      x: x - 10,
      y: y - 7,
      w: 20,
      h: 14,
      vx: (dx / length) * speed,
      vy: (dy / length) * speed,
      life: 4,
    });
  }
}
