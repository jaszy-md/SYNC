import { GROUND, PLATFORMS, ENTRANCE, leftWall, rightWall } from './foundationLayout.js';
const offscreen = (p, c) => {
  const q = c.point(p);
  return q.x + q.w <= 0 || q.x >= 1200 || q.y + q.h <= 0 || q.y >= 660;
};
const safelyVisible = (p, c) => {
  const q = c.point(p);
  return q.x >= 20 && q.x + q.w <= 1180 && q.y >= 70 && q.y + q.h <= 620;
};
// Pull only the leading player back to a visible, supported position at the laggard.
export class PyramidTether {
  elapsed = 0;
  pull = null;
  view = null;
  get countdown() {
    return this.elapsed > 0 && !this.pull ? Math.max(1, Math.ceil(3 - this.elapsed)) : null;
  }
  locked(id) {
    return this.pull?.id === id;
  }
  laggard(s) {
    return s.scene === 'interior'
      ? [...s.players].sort((a, b) => b.y + b.h - (a.y + a.h))[0]
      : [...s.players].sort((a, b) => a.x - b.x)[0];
  }
  reset() {
    this.elapsed = 0;
    this.pull = null;
    this.view = null;
  }
  update(dt, s) {
    if (!(dt > 0)) return;
    if (
      s.doorTransition ||
      s.opening?.active ||
      s.energy.locked ||
      s.respawnView ||
      s.respawns.some((r) => r?.active)
    ) {
      this.reset();
      return;
    }
    if (this.pull) {
      const a = this.pull,
        p = s.players[a.id];
      a.t = Math.min(1, a.t + dt / a.duration);
      const t = a.t * a.t * (3 - 2 * a.t);
      const x = a.x + (a.target.x - a.x) * t,
        y = a.y + (a.target.y - a.y) * t;
      Object.assign(p, {
        vx: (x - p.x) / dt,
        vy: (y - p.y) / dt,
        x,
        y,
        grounded: false,
      });
      if (a.t === 1) {
        p.grounded = true;
        p.vx = 0;
        p.vy = 0;
        this.reset();
      }
      return;
    }
    const hidden = s.players.map((p) => offscreen(p, s.camera));
    // Both players can temporarily be outside a held view after reunion. Let the
    // normal camera catch up rather than starting another return animation.
    const [a, b] = s.players;
    const reunited = Math.abs(a.y + a.h - b.y - b.h) < 280 && Math.abs(a.x - b.x) < 400;
    // Once started, keep the same separation episode until both characters are
    // comfortably visible. A single visible pixel must not switch camera mode.
    const backTogether = this.view
      ? s.players.every((p) => safelyVisible(p, s.camera))
      : !hidden.some(Boolean);
    if (backTogether || (hidden.every(Boolean) && reunited)) {
      this.elapsed = 0;
      this.view = null;
      return;
    }
    this.view ??= { x: s.camera.x, y: s.camera.y };
    this.elapsed += dt;
    if (this.elapsed < 3) return;
    const behind = this.laggard(s);
    if (!behind.grounded) return;
    const support = [
      GROUND,
      ...(s.platforms ?? PLATFORMS),
      s.scene === 'interior' ? ENTRANCE.innerHeader : ENTRANCE.roof,
    ].find(
      (r) =>
        Math.abs(behind.y + behind.h - r.y) < 2 &&
        behind.x < r.x + r.w &&
        behind.x + behind.w > r.x,
    );
    if (!support) return;
    const p = s.players[1 - behind.id],
      feet = support.y;
    const lo = Math.max(support.x + 4, s.scene === 'interior' ? leftWall(feet - p.h) + 8 : 0);
    const hi = Math.min(
      support.x + support.w - p.w - 4,
      s.scene === 'interior' ? rightWall(feet - p.h) - p.w - 8 : 3300 - p.w,
    );
    const side = behind.x + behind.w / 2 < support.x + support.w / 2 ? 36 : -36;
    const x = Math.max(lo, Math.min(hi, behind.x + side));
    this.pull = {
      id: p.id,
      anchor: behind.id,
      x: p.x,
      y: p.y,
      target: { x, y: feet - p.h },
      t: 0,
      duration: Math.max(1.2, Math.hypot(x - p.x, feet - p.h - p.y) / 900),
    };
  }
  draw(ctx, frame) {
    if (this.pull) {
      const p = frame.camera.point(frame.players[this.pull.id]);
      ctx.save();
      ctx.strokeStyle = this.pull.id ? '#ffd18c' : '#8de4ef';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(p.x + p.w / 2, p.y + p.h / 2, p.w / 2 + 9, p.h / 2 + 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (!this.countdown && !this.pull) return;
    ctx.save();
    ctx.fillStyle = '#18252de8';
    ctx.fillRect(430, 580, 340, 50);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f1d59d';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(
      this.pull
        ? 'TERUG NAAR P' + (this.pull.anchor + 1)
        : 'BLIJF BIJ ELKAAR  ·  ' + this.countdown,
      600,
      610,
    );
    ctx.restore();
  }
}
