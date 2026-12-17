import { ENTRANCE as E, WORLD } from './foundationLayout.js';

export class EntranceFailure {
  elapsed = 0;
  impacted = false;
  constructor(kind, stage) {
    this.kind = kind;
    const xs = stage.players.map((p) => p.x);
    this.block = {
      x: Math.min(...xs) - 30,
      y: WORLD.ground - 520,
      w: Math.max(...xs) - Math.min(...xs) + 88,
      h: 92,
    };
    stage.entrance.glyph.close();
    stage.stopAutoplay();
    stage.tether.reset();
    stage.players.forEach((p) => {
      p.vx = 0;
      p.vy = 0;
    });
    stage.say(
      kind === 'lock' ? 0 : 1,
      kind === 'lock' ? 'De piramide sluit ons buiten…' : 'Pas op! Van boven!',
    );
  }
  update(dt, s, inputs) {
    this.elapsed += dt;
    if (this.kind === 'lock') {
      s.entrance.progress = 0;
      s.entrance.done = false;
      if (this.elapsed > 2 && inputs.some((a) => a.interact)) s.reset();
      return;
    }
    if (!this.impacted) {
      this.block.y = Math.min(
        WORLD.ground - this.block.h,
        WORLD.ground - 520 + 700 * this.elapsed * this.elapsed,
      );
      if (this.block.y + this.block.h >= WORLD.ground) {
        this.impacted = true;
        for (const p of s.players) s.hurt(p.id, { spikeDeath: true });
      }
    }
    if (this.elapsed > 4) {
      s.entrance.glyph.resetSelection();
      s.entrance.failure = null;
    }
  }
  drawWorld(ctx, s) {
    if (this.kind === 'danger') {
      const b = this.block;
      ctx.save();
      ctx.fillStyle = '#25282366';
      ctx.beginPath();
      ctx.ellipse(b.x + b.w / 2, WORLD.ground, b.w * 0.6, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      s.assets.sandstone(ctx, b.x, b.y, b.w, b.h);
      if (this.impacted && this.elapsed < 1.6) {
        ctx.fillStyle = '#ddc28f88';
        for (let i = 0; i < 24; i++)
          ctx.fillRect(b.x + ((i * 29) % b.w), WORLD.ground - ((i * 17 + s.time * 40) % 65), 3, 3);
      }
      ctx.restore();
    } else {
      const d = E.gate;
      ctx.save();
      ctx.strokeStyle = '#4b4339';
      ctx.lineWidth = 7;
      for (let i = 0; i < 5; i++) {
        const y = d.y + 20 + i * 27;
        ctx.beginPath();
        ctx.moveTo(d.x, y);
        ctx.lineTo(d.x + d.w * Math.min(1, this.elapsed / 0.7), y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  drawOverlay(ctx) {
    if (this.kind !== 'lock' || this.elapsed < 1) return;
    ctx.save();
    ctx.fillStyle = '#050804c9';
    ctx.fillRect(0, 0, 1200, 660);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6a4a';
    ctx.font = '900 54px ui-monospace, monospace';
    ctx.fillText('GAME OVER', 600, 310);
    ctx.fillStyle = '#eff4e6';
    ctx.font = '700 15px ui-monospace, monospace';
    ctx.fillText('Het vergrendelingszegel heeft de piramide afgesloten.', 600, 350);
    if (this.elapsed > 2) ctx.fillText('Interactie · opnieuw proberen', 600, 387);
    ctx.restore();
  }
}
