// A shared, fixed-size view: player distance never shrinks the game.
export class PyramidCamera {
  constructor(players, bounds = { width: 3300, top: 900, bottom: 2720 }) {
    this.bounds = bounds;
    this.scene = 'exterior';
    this.x = 600;
    this.y = players[0].y - 180;
    this.scale = 1;
    this.update(10, players);
  }
  setScene(scene, players) {
    this.scene = scene;
    this.update(10, players);
  }
  update(dt, players) {
    const left = Math.min(...players.map((p) => p.x)),
      right = Math.max(...players.map((p) => p.x + p.w));
    const top = Math.min(...players.map((p) => p.y)),
      bottom = Math.max(...players.map((p) => p.y + p.h));
    const k = 1 - Math.exp(-dt * 5),
      look = this.scene === 'interior' ? 130 : 0;
    let targetX = (left + right) / 2 + look,
      targetY = (top + bottom) / 2 - 85;
    // Following an actual fall is preferable to zooming the entire level out.
    if (bottom - top > 530) {
      const lower = players.reduce((a, b) => (a.y > b.y ? a : b));
      targetY = lower.y + lower.h / 2 - 85;
    }
    this.x += (targetX - this.x) * k;
    this.y += (targetY - this.y) * k;
    if (right - left <= 1100) this.x = Math.max(right - 550, Math.min(left + 550, this.x));
    if (bottom - top <= 550) this.y = Math.max(bottom - 285, Math.min(top + 285, this.y));
    const b = this.bounds,
      lowerBound = b.bottom - (this.scene === 'interior' ? 60 : 0);
    this.x = Math.max(600, Math.min(b.width - 600, this.x));
    this.y = Math.max(b.top + 330, Math.min(lowerBound - 330, this.y));
  }
  // Wait for the partner at the shared view's edge while walking up/down stairs.
  // Gravity remains untouched, so a fall is always physical.
  constrainInput(player, partner, input, solids) {
    let move = input.move ?? 0,
      jump = input.jump;
    if (Math.abs(player.x - partner.x) > 990 && Math.sign(move) === Math.sign(player.x - partner.x))
      move = 0;
    const gap = player.y - partner.y;
    if (gap < -400) jump = false;
    if (Math.abs(gap) > 400 && move && player.grounded) {
      const cx = player.x + player.w / 2,
        feet = player.y + player.h;
      const stair = solids.find(
        (r) =>
          r.id && r.surfaceY && cx >= r.x && cx <= r.x + r.w && Math.abs(feet - r.surfaceY(cx)) < 2,
      );
      if (stair) {
        const rise = stair.surfaceY(cx + move * 8) - feet;
        if (rise * gap > 0) move = 0;
      }
    }
    return { ...input, move, jump };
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
    ctx.translate(600, 330);
    ctx.translate(-this.x, -this.y);
  }
  point(p) {
    return { ...p, x: 600 + p.x - this.x, y: 330 + p.y - this.y, w: p.w ?? 0, h: p.h ?? 0 };
  }
}
