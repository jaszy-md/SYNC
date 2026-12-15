export class PyramidCamera {
  constructor(players) {
    this.x = 600;
    this.y = players[0].y - 180;
    this.scale = 1;
  }
  update(dt, players) {
    const left = Math.min(...players.map((p) => p.x)),
      right = Math.max(...players.map((p) => p.x + p.w)),
      top = Math.min(...players.map((p) => p.y)),
      bottom = Math.max(...players.map((p) => p.y + p.h));
    const fit = Math.min(1.05, 1100 / (right - left + 160), 530 / (bottom - top + 160));
    const k = 1 - Math.exp(-dt * 5);
    this.scale = Math.min(fit, this.scale + (fit - this.scale) * k);
    this.x += (Math.max(500, Math.min(700, (left + right) / 2)) - this.x) * k;
    this.y += ((top + bottom) / 2 - this.y) * k;
    const hx = 550 / this.scale,
      hy = 270 / this.scale;
    this.x = Math.max(right - hx, Math.min(left + hx, this.x));
    this.y = Math.max(bottom - hy, Math.min(top + hy, this.y));
  }
  apply(ctx) {
    ctx.translate(600, 330);
    ctx.scale(this.scale, this.scale);
    ctx.translate(-this.x, -this.y);
  }
  point(p) {
    return {
      ...p,
      x: 600 + (p.x - this.x) * this.scale,
      y: 330 + (p.y - this.y) * this.scale,
      w: (p.w ?? 0) * this.scale,
      h: (p.h ?? 0) * this.scale,
    };
  }
}
