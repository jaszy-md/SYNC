import { WORLD } from './foundationLayout.js';
import { ANUBIS } from './anubisConfig.js';
import { getPlayerSpriteBounds } from '../../entities/player/playerRenderer.js';

export const DOOR_SPIKES = {
  x: ANUBIS.steps[0].x,
  y: WORLD.ground,
  w: 1908 - ANUBIS.steps[0].x,
  height: 58,
};

// Implements the existing local respawn presentation interface; no shared sprite changes.
export class SpikeDeath {
  elapsed = 0;
  duration = 1.8;
  constructor(finish) {
    this.finish = finish;
  }
  get active() {
    return this.elapsed < this.duration;
  }
  get playerOpacity() {
    return Math.min(1, (this.duration - this.elapsed) / 0.35);
  }
  update(dt) {
    if (!this.active) return;
    this.elapsed = Math.min(this.duration, this.elapsed + dt);
    if (!this.active) this.finish();
  }
  draw(ctx, [p]) {
    if (!this.active) return;
    ctx.save();
    ctx.globalAlpha *= this.playerOpacity;
    if (Math.floor(this.elapsed * 7) % 2 === 0) {
      ctx.filter = 'sepia(1) saturate(9) hue-rotate(320deg)';
      p.draw(ctx);
      ctx.filter = 'none';
    }
    const b = getPlayerSpriteBounds(p, 'idle'),
      y = b.y + b.h * 0.16;
    for (const dx of [-3.3, 3.3]) {
      const x = p.x + p.w / 2 + dx;
      ctx.beginPath();
      ctx.moveTo(x - 2, y - 2);
      ctx.lineTo(x + 2, y + 2);
      ctx.moveTo(x + 2, y - 2);
      ctx.lineTo(x - 2, y + 2);
      ctx.strokeStyle = '#301419';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = '#fff1db';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    ctx.restore();
  }
}

export class DoorSpikeTrap {
  remaining = 0;
  update(dt, s) {
    this.remaining = Math.max(0, this.remaining - dt);
    if (s.scene !== 'interior' || !s.scales?.done) return;
    for (const p of s.players) {
      if (
        p.x + p.w <= DOOR_SPIKES.x ||
        p.x >= DOOR_SPIKES.x + DOOR_SPIKES.w ||
        Math.abs(p.y + p.h - DOOR_SPIKES.y) > 3 ||
        !p.grounded ||
        s.respawns[p.id]?.active ||
        s.health[p.id].invulnerable > 0
      )
        continue;
      this.remaining = 2;
      s.hurt(p.id, { spikeDeath: true });
      s.say(p.id, 'Auuuuu!');
      // The final health point may reset the whole stage after the animation.
    }
  }
  draw(ctx) {
    if (this.remaining <= 0) return;
    const r = DOOR_SPIKES;
    ctx.save();
    const count = Math.ceil(r.w / 28),
      spacing = r.w / count;
    const height =
      r.height * Math.min(1, Math.max(0, this.remaining / 0.22), (2 - this.remaining) / 0.07);
    if (height > 0)
      for (let i = 0; i < count; i++) {
        const x = r.x + i * spacing;
        ctx.fillStyle = '#b6b3a0';
        ctx.strokeStyle = '#393b36';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, r.y);
        ctx.lineTo(x + spacing / 2, r.y - height);
        ctx.lineTo(x + spacing, r.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e6dbc1';
        ctx.beginPath();
        ctx.moveTo(x, r.y);
        ctx.lineTo(x + spacing / 2, r.y - height);
        ctx.lineTo(x + spacing * 0.4, r.y);
        ctx.closePath();
        ctx.fill();
      }
    ctx.restore();
  }
}

export function partnerRespawn(s, id) {
  const p = s.players[id],
    other = s.players[1 - id];
  if (!s.respawns[other.id]?.active) {
    const support = s.solids
      .filter(
        (r) =>
          !r.surfaceY &&
          r.y >= other.y + other.h - 2 &&
          other.x < r.x + r.w &&
          other.x + other.w > r.x,
      )
      .sort((a, b) => a.y - b.y)[0];
    if (support && support.w >= p.w + 8) {
      const positions = [other.x - p.w - 10, other.x + other.w + 10];
      for (let x of positions) {
        x = Math.max(support.x + 4, Math.min(support.x + support.w - p.w - 4, x));
        if (x < other.x + other.w + 4 && x + p.w > other.x - 4) continue;
        if (support.y === WORLD.ground && x + p.w > DOOR_SPIKES.x) continue;
        const y = support.y - p.h;
        if (
          !s.solids.some(
            (r) =>
              r !== support &&
              !r.surfaceY &&
              x < r.x + r.w &&
              x + p.w > r.x &&
              y < r.y + r.h &&
              y + p.h > r.y,
          )
        )
          return { x, y: support.y };
      }
    }
  }
  return s.checkpoints[id];
}
