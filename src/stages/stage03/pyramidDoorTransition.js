export const ENTRY_PARKING = [885, 845];
export const EXIT_PARKING = [700, 660];
const DARKEN = 0.38,
  HOLD = 0.12,
  REVEAL = 1.2;
const clamp = (n) => Math.max(0, Math.min(1, n));
// Switch the scene and doorway positions only while the screen is fully covered.
export class PyramidDoorTransition {
  constructor(target) {
    this.target = target;
    this.elapsed = 0;
    this.switched = false;
  }
  get surroundOpacity() {
    return this.target === 'interior'
      ? clamp((this.elapsed - DARKEN - HOLD) / REVEAL)
      : 1 - clamp(this.elapsed / DARKEN);
  }
  get active() {
    return this.elapsed < DARKEN + HOLD + REVEAL;
  }
  get phase() {
    return this.elapsed < DARKEN ? 'darken' : this.elapsed < DARKEN + HOLD ? 'covered' : 'reveal';
  }
  update(dt, stage) {
    this.elapsed += dt;
    if (!this.switched && this.elapsed >= DARKEN) {
      this.switched = true;
      stage.arriveThroughDoor?.(this.target);
      stage.scene = this.target;
      stage.room = this.target;
      stage.camera.setScene(this.target, stage.players);
    }
  }
  draw(ctx, reduced = false) {
    if (!this.active) return;
    const w = ctx.canvas.width,
      h = ctx.canvas.height;
    ctx.save();
    ctx.fillStyle = '#030609';
    if (this.phase !== 'reveal') {
      const alpha = clamp(this.elapsed / DARKEN);
      ctx.globalAlpha = alpha * alpha * (3 - 2 * alpha);
      ctx.fillRect(0, 0, w, h);
    } else {
      const t = clamp((this.elapsed - DARKEN - HOLD) / REVEAL);
      if (reduced) {
        ctx.globalAlpha = 1 - t;
        ctx.fillRect(0, 0, w, h);
      } else {
        const front = -42 + (h + 84) * t;
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, front);
        for (let x = 0; x <= w + 24; x += 24) {
          const ripple = Math.sin(x * 0.013) * 15 + Math.sin(x * 0.037 + 0.8) * 7;
          ctx.lineTo(x, front + ripple);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.shadowColor = '#030609';
        ctx.shadowBlur = 14;
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
