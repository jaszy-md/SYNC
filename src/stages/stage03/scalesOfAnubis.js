import { drawBalance } from './anubisView.js';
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
  const task = s.scales;
  if (!task) return;
  const statue = ANUBIS.statue,
    r = ANUBIS.interaction,
    g = ANUBIS.gate;
  ctx.save();
  ctx.fillStyle = '#18221b44';
  ctx.beginPath();
  ctx.ellipse(statue.x, 2600, 68, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  s.assets.sandstone(ctx, statue.x - 58, 2585, 116, 15, true);
  s.assets.anubis(ctx, statue.x, 2585, 106, 210, task.done ? 1 : 0);
  const scale = 0.4;
  ctx.save();
  ctx.translate(r.x + r.w / 2 - 480 * scale, 2600 - 444 * scale);
  ctx.scale(scale, scale);
  drawBalance(ctx, task.panel?.balance.angle ?? 0, task.done ? 1 : 0);
  s.assets.glyph(ctx, 480, 302, 'ankh', '#ebc774', 31);
  ctx.restore();
  ctx.fillStyle = '#18221b';
  ctx.fillRect(g.x, g.y, g.w, g.h);
  const depth = ctx.createLinearGradient(g.x, 0, g.x + g.w, 0);
  depth.addColorStop(0, '#1c2927');
  depth.addColorStop(1, '#0e1a1b');
  ctx.fillStyle = depth;
  ctx.fillRect(g.x, g.y, g.w, g.h);
  s.assets.sandstone(ctx, g.x - 22, g.y, 22, g.h, true);
  s.assets.sandstone(ctx, g.x + g.w, g.y, 22, g.h, true);
  s.assets.sandstone(ctx, g.x - 27, g.y - 24, g.w + 54, 24, true);
  for (const x of [g.x - 11, g.x + g.w + 11])
    for (let i = 0; i < 3; i++)
      s.assets.glyph(ctx, x, g.y + 38 + i * 66, ['ankh', 'eye', 'wave'][i], '#9c7d39', 16);
  const gate = task.solids[0];
  if (gate) {
    s.assets.sandstone(ctx, gate.x, gate.y, gate.w, gate.h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(gate.x, gate.y, gate.w, gate.h);
    ctx.clip();
    ctx.fillStyle = '#3c6463';
    ctx.fillRect(g.x + 7, g.y + 7, g.w - 14, 6);
    ctx.strokeStyle = '#cbaa57';
    ctx.lineWidth = 2;
    ctx.strokeRect(g.x + 7, g.y + 7, g.w - 14, g.h - 14);
    s.assets.glyph(ctx, g.x + g.w / 2, g.y + 85, 'eye', '#e7c56e', 38);
    ctx.restore();
  }
  s.assets.glyph(ctx, g.x + g.w / 2, g.y - 11, 'scarab', task.done ? '#b8e3bf' : '#906d31', 20);
  if (task.gateProgress > 0 && task.gateProgress < 1 && !s.motion?.matches) {
    ctx.fillStyle = '#f0d7a399';
    for (let i = 0; i < 16; i++) {
      const t = (s.time * 1.1 + i * 0.17) % 1;
      ctx.fillRect(g.x + ((i * 19) % g.w), g.y + g.h * (1 - task.gateProgress) + t * 25, 2, 2);
    }
  }
  ctx.restore();
}
