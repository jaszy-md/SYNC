import { INTERIOR } from './foundationLayout.js';
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smoothstep = (t) => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
// Critically damped follow, with a speed limit for distant focus changes.
function damp(current, target, velocity, dt, smoothTime = 0.24, speed = 1200) {
  const omega = 2 / smoothTime,
    x = omega * dt,
    decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = clamp(current - target, -speed * smoothTime, speed * smoothTime),
    adjusted = current - change;
  const temp = (velocity + omega * change) * dt;
  return { value: adjusted + (change + temp) * decay, velocity: (velocity - omega * temp) * decay };
}
export class PyramidCamera {
  constructor(players, bounds = { width: 3300, top: -700, bottom: 2720 }) {
    this.bounds = bounds;
    this.scene = 'exterior';
    this.focus = 0;
    this.fallFollow = 0;
    this.x = 600;
    this.y = 0;
    this.scale = 1;
    this.velocityY = 0;
    this.velocityX = 0;
    this.lastMoves = [0, 0];
    this.snap(players);
  }
  limits() {
    return {
      top: this.bounds.top + 330,
      bottom: this.bounds.bottom - (this.scene === 'interior' ? 60 : 0) - 330,
    };
  }
  snap(players) {
    const b = this.limits();
    this.x =
      this.scene === 'interior'
        ? INTERIOR.center
        : clamp((players[0].x + players[1].x) / 2, 600, this.bounds.width - 600);
    this.y = clamp(
      (Math.min(...players.map((p) => p.y)) + Math.max(...players.map((p) => p.y + p.h))) / 2 - 95,
      b.top,
      b.bottom,
    );
    this.velocityY = 0;
    this.velocityX = 0;
  }
  setScene(scene, players) {
    this.scene = scene;
    this.snap(players);
  }
  update(dt, players, inputs = []) {
    // A held horizontal key no longer steals focus every simulation tick.
    const active = inputs
      .map((a, id) => ({ a, id }))
      .filter(({ a, id }) => a?.jump || (a?.move && !this.lastMoves[id]));
    if (active.length === 1) this.focus = active[0].id;
    this.lastMoves = players.map((_, id) => inputs[id]?.move ?? 0);
    const left = Math.min(...players.map((p) => p.x)),
      right = Math.max(...players.map((p) => p.x + p.w));
    const top = Math.min(...players.map((p) => p.y)),
      bottom = Math.max(...players.map((p) => p.y + p.h));
    const together = (top + bottom) / 2,
      p = players[this.focus],
      individual = p.y + p.h / 2;
    // Blend across the separation boundary instead of abruptly swapping targets.
    const blend = smoothstep((bottom - top - 460) / 180);
    let anchor = together + (individual - together) * blend;
    const falling = [...players]
      .filter((p) => !p.grounded && p.vy > 300)
      .sort((a, b) => b.y - a.y)[0];
    const fallTarget = falling ? smoothstep((falling.vy - 300) / 400) : 0;
    this.fallFollow += (fallTarget - this.fallFollow) * (1 - Math.exp(-dt * 12));
    if (falling) anchor += (falling.y + falling.h / 2 - anchor) * this.fallFollow;
    let target = this.y;
    if (anchor < this.y - 20) target = anchor + 20;
    else if (anchor > this.y + 160 - 70 * this.fallFollow)
      target = anchor - (160 - 70 * this.fallFollow);
    const limits = this.limits();
    target = clamp(target, limits.top, limits.bottom);
    const next = damp(
      this.y,
      target,
      this.velocityY,
      dt,
      0.24 - 0.14 * this.fallFollow,
      1200 + 1000 * this.fallFollow,
    );
    this.y = clamp(next.value, limits.top, limits.bottom);
    this.velocityY = next.velocity;
    if (this.scene === 'interior') this.x = INTERIOR.center;
    else {
      const nextX = damp(
        this.x,
        clamp((left + right) / 2, 600, this.bounds.width - 600),
        this.velocityX,
        dt,
      );
      this.x = nextX.value;
      this.velocityX = nextX.velocity;
    }
  }
  followBelow(dt, player, view) {
    // Preserve the held view horizontally and never turn upward toward the leader.
    // Leave room beneath the laggard's feet, including anticipation during a fall.
    const target = Math.max(
      view.y,
      Math.min(this.limits().bottom, player.y + player.h - 250 + Math.max(0, player.vy) * 0.14),
    );
    const falling = smoothstep(((player.vy ?? 0) - 120) / 500);
    const gentle = 0.45 + 0.4 * smoothstep((target - view.y - 100) / 700);
    const next = damp(
      view.y,
      target,
      Math.max(0, this.velocityY),
      dt,
      gentle - (gentle - 0.1) * falling,
      600 + 1600 * falling,
    );
    this.x = view.x;
    this.y = Math.max(view.y, Math.min(target, next.value));
    this.velocityX = 0;
    this.velocityY = this.y < target ? Math.max(0, next.velocity) : 0;
    this.fallFollow = 0;
    view.y = this.y;
  }
  followRespawn(dt, players) {
    const top = Math.min(...players.map((p) => p.y)),
      bottom = Math.max(...players.map((p) => p.y + p.h));
    const target = clamp((top + bottom) / 2 - 70, this.limits().top, this.limits().bottom);
    const next = damp(this.y, target, this.velocityY, dt, 0.18, 2200);
    this.y = clamp(next.value, this.limits().top, this.limits().bottom);
    this.velocityY = next.velocity;
    const x =
      this.scene === 'interior'
        ? INTERIOR.center
        : clamp((players[0].x + players[1].x) / 2, 600, this.bounds.width - 600);
    const nextX = damp(this.x, x, this.velocityX, dt, 0.18, 2200);
    this.x = this.scene === 'interior' ? x : nextX.value;
    this.velocityX = nextX.velocity;
    this.fallFollow = 0;
    return Math.abs(this.y - target) < 3 && Math.abs(this.x - x) < 3;
  }
  edgeHints(players) {
    return players.flatMap((p) => {
      const q = this.point(p);
      if (q.x >= 0 && q.x + q.w <= 1200 && q.y >= 0 && q.y + q.h <= 660) return [];
      return [
        {
          id: p.id,
          x: clamp(q.x + q.w / 2, 28, 1172),
          y: clamp(q.y + q.h / 2, 78, 620),
          angle: Math.atan2(q.y + q.h / 2 - 330, q.x + q.w / 2 - 600),
        },
      ];
    });
  }
  apply(ctx) {
    ctx.translate(600 - this.x, 330 - this.y);
  }
  point(p) {
    return { ...p, x: 600 + p.x - this.x, y: 330 + p.y - this.y, w: p.w ?? 0, h: p.h ?? 0 };
  }
}
