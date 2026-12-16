// Camera state is independent of puzzle state and remains in world coordinates.
export class PyramidCamera {
  constructor(players, bounds = { width: 3000, top: 900, bottom: 2720 }) {
    this.bounds = bounds;
    this.x = 600;
    this.y = players[0].y - 180;
    this.scale = 1;
    this.update(10, players);
  }
  update(dt, players) {
    const left = Math.min(...players.map((p) => p.x)),
      right = Math.max(...players.map((p) => p.x + p.w));
    const top = Math.min(...players.map((p) => p.y)),
      bottom = Math.max(...players.map((p) => p.y + p.h));
    const b = this.bounds,
      minScale = Math.max(1200 / b.width, 660 / (b.bottom - b.top));
    const fit = Math.max(
      minScale,
      Math.min(1.05, 1100 / (right - left + 130), 550 / (bottom - top + 130)),
    );
    const k = 1 - Math.exp(-dt * 5);
    this.scale = Math.min(fit, this.scale + (fit - this.scale) * k);
    this.x += ((left + right) / 2 - this.x) * k;
    this.y += ((top + bottom) / 2 - 85 - this.y) * k;
    const hx = 550 / this.scale,
      hy = 285 / this.scale;
    this.x = Math.max(right - hx, Math.min(left + hx, this.x));
    this.y = Math.max(bottom - hy, Math.min(top + hy, this.y));
    const halfW = 600 / this.scale,
      halfH = 330 / this.scale;
    this.x = Math.max(halfW, Math.min(b.width - halfW, this.x));
    this.y = Math.max(b.top + halfH, Math.min(b.bottom - halfH, this.y));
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
