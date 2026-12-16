import { INTERIOR } from './foundationLayout.js';
// A fixed-scale, vertically scrolling playfield. Camera code never alters input.
export class PyramidCamera {
  constructor(players, bounds = { width: 3300, top: -700, bottom: 2720 }) {
    this.bounds = bounds;
    this.scene = 'exterior';
    this.focus = 0;
    this.x = 600;
    this.y = players[0].y - 180;
    this.scale = 1;
    this.update(10, players);
  }
  setScene(scene, players) {
    this.scene = scene;
    this.update(10, players);
  }
  update(dt, players, inputs = []) {
    const active = inputs.map((a, id) => ({ a, id })).filter(({ a }) => a?.jump || a?.move);
    if (active.length === 1) this.focus = active[0].id;
    else for (const { a, id } of active) if (a.jump) this.focus = id;
    const left = Math.min(...players.map((p) => p.x)),
      right = Math.max(...players.map((p) => p.x + p.w));
    const top = Math.min(...players.map((p) => p.y)),
      bottom = Math.max(...players.map((p) => p.y + p.h));
    const k = 1 - Math.exp(-dt * 5);
    let anchor = (top + bottom) / 2;
    if (bottom - top > 510) {
      const p = players[this.focus];
      anchor = p.y + p.h / 2;
    }
    // A vertical dead zone absorbs individual hop arcs; scrolling follows progress.
    let targetY = this.y;
    if (anchor < this.y - 20) targetY = anchor + 20;
    else if (anchor > this.y + 160) targetY = anchor - 160;
    this.y += (targetY - this.y) * k;
    if (this.scene === 'interior') this.x = INTERIOR.center;
    else {
      this.x += ((left + right) / 2 - this.x) * k;
      if (right - left <= 1100) this.x = Math.max(right - 550, Math.min(left + 550, this.x));
      this.x = Math.max(600, Math.min(this.bounds.width - 600, this.x));
    }
    this.y = Math.max(
      this.bounds.top + 330,
      Math.min(this.bounds.bottom - (this.scene === 'interior' ? 60 : 0) - 330, this.y),
    );
  }
  edgeHints(players) {
    return players.flatMap((p) => {
      const q = this.point(p);
      if (q.x >= 0 && q.x + q.w <= 1200 && q.y >= 0 && q.y + q.h <= 660) return [];
      return [
        {
          id: p.id,
          x: Math.max(28, Math.min(1172, q.x + q.w / 2)),
          y: Math.max(78, Math.min(620, q.y + q.h / 2)),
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
