import { SnakeAmbush } from './entranceSnakes.js';
import { COLLAPSE_END, LOCK_RESTART_DELAY, drawEntranceCollapse } from './entranceCollapse.js';
import { gateSounds } from '../../shared/gate/gateAudio.js';

export class EntranceFailure {
  elapsed = 0;
  impacted = false;
  constructor(kind, stage) {
    this.kind = kind;
    if (kind === 'danger') this.snakes = new SnakeAmbush(stage);
    else gateSounds.stone(COLLAPSE_END);
    stage.entrance.glyph.close();
    stage.stopAutoplay();
    stage.tether.reset();
    stage.players.forEach((p) => {
      p.vx = 0;
      p.vy = 0;
    });
    stage.say(
      kind === 'lock' ? 0 : 1,
      kind === 'lock' ? 'Het zegel… de ingang stort in!' : 'Die stenen… slangen uit de deur!',
    );
  }
  update(dt, s) {
    this.elapsed += dt;
    if (this.kind === 'lock') {
      s.entrance.progress = 0;
      s.entrance.done = false;
      this.impacted = this.elapsed >= COLLAPSE_END;
      if (this.elapsed >= COLLAPSE_END + LOCK_RESTART_DELAY) s.reset();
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
      drawEntranceCollapse(ctx, this.elapsed, s.motion?.matches);
    }
  }
  drawForeground(ctx, s) {
    if (this.kind === 'danger') this.snakes.drawSnakes(ctx, s);
  }
  drawOverlay(ctx) {
    if (this.kind !== 'lock' || this.elapsed < COLLAPSE_END) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (this.elapsed - COLLAPSE_END) / 0.35);
    ctx.fillStyle = '#10191c38';
    ctx.fillRect(0, 0, 1200, 660);
    ctx.textAlign = 'center';
    ctx.shadowColor = '#142a30';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 3;
    ctx.font = '900 34px ui-monospace, monospace';
    ctx.fillStyle = '#a0d8cf';
    ctx.fillText('GAME OVER', 602, 312);
    ctx.fillStyle = '#f1d291';
    ctx.fillText('GAME OVER', 600, 310);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText(
      'OPNIEUW IN ' + Math.max(1, Math.ceil(COLLAPSE_END + LOCK_RESTART_DELAY - this.elapsed)),
      600,
      339,
    );
    ctx.restore();
  }
}
