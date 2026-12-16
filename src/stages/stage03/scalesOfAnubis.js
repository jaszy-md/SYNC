import { ANUBIS } from './anubisConfig.js';
import { AnubisPanel } from './anubisPanel.js';
import { inReach } from '../stage02/gate/forgottenGate.js';
export class ScalesOfAnubis {
  constructor() {
    this.done = false;
    this.gateProgress = 0;
    this.panel = null;
  }
  near(p, s) {
    return (
      s.scene === 'interior' &&
      p.grounded &&
      !s.respawns[p.id]?.active &&
      inReach(p, ANUBIS.interaction, 40)
    );
  }
  update(dt, s, actions) {
    if (this.done) this.gateProgress = Math.min(1, this.gateProgress + dt / 0.95);
    if (this.panel?.visible) {
      this.panel.update(dt, s, actions);
      return;
    }
    if (!this.done && s.players.every((p) => this.near(p, s)) && actions.some((a) => a.interact)) {
      this.panel ??= new AnubisPanel(() => {
        this.done = true;
        s.taskCompleted(1);
      });
      this.panel.open();
      s.panel = this.panel;
      s.tether.reset();
    }
  }
  get solids() {
    return this.gateProgress < 1
      ? [{ ...ANUBIS.gate, h: ANUBIS.gate.h * (1 - this.gateProgress), id: 'anubis-gate' }]
      : [];
  }
}
export function drawAnubisWorld(ctx, s) {
  const t = s.scales;
  if (!t) return;
  const r = ANUBIS.interaction;
  ctx.fillStyle = '#363128';
  ctx.fillRect(1180, 2440, 65, 160);
  s.assets.glyph(ctx, 1212, 2480, 'ankh', '#cfab51', 35);
  ctx.strokeStyle = '#e7c56e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(r.x + 80, 2530);
  ctx.lineTo(r.x + 80, 2590);
  ctx.moveTo(r.x + 20, 2540);
  ctx.lineTo(r.x + 140, 2540);
  ctx.stroke();
  for (const x of [r.x + 25, r.x + 135]) {
    ctx.beginPath();
    ctx.ellipse(x, 2565, 22, 9, 0, 0, Math.PI);
    ctx.stroke();
  }
  s.assets.sandstone(ctx, 1720, 2358, 100, 22, true);
  s.assets.sandstone(ctx, 1790, 2380, 105, 220);
  const gate = t.solids[0];
  if (gate) s.assets.sandstone(ctx, gate.x, gate.y, gate.w, gate.h, true);
}
