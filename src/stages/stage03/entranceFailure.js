import { SnakeAmbush } from './entranceSnakes.js';
import { ENTRANCE as E } from './foundationLayout.js';

export class EntranceFailure {
  elapsed = 0;
  impacted = false;
  constructor(kind, stage) {
    this.kind = kind;
    if (kind === 'danger') this.snakes = new SnakeAmbush(stage);
    stage.entrance.glyph.close();
    stage.stopAutoplay();
    stage.tether.reset();
    stage.players.forEach((p) => {
      p.vx = 0;
      p.vy = 0;
    });
    stage.say(
      kind === 'lock' ? 0 : 1,
      kind === 'lock' ? 'De piramide sluit ons buiten…' : 'Die stenen… slangen uit de deur!',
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
    this.snakes.update(dt, s);
    this.impacted = this.snakes.attacked;
    if (this.elapsed > 5 && !s.respawns.some((r) => r?.active)) {
      s.entrance.glyph.resetSelection();
      s.entrance.failure = null;
    }
  }
  drawWorld(ctx, s) {
    if (this.kind === 'danger') {
      this.snakes.drawHatch(ctx, s);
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
  drawForeground(ctx, s) {
    if (this.kind === 'danger') this.snakes.drawSnakes(ctx, s);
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
