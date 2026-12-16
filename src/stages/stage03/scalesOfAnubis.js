import { drawBalance } from './anubisView.js';
import { ANUBIS } from './anubisConfig.js';
import { AnubisPanel } from './anubisPanel.js';
import { inReach } from '../stage02/gate/forgottenGate.js';
import { drawSpeechBubble } from '../../ui/components/speechBubble.js';
export class ScalesOfAnubis {
  constructor() {
    this.done = false;
    this.gateProgress = 0;
    this.panel = null;
    this.upperDoorActivated = false;
    this.speaking = false;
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
    this.speaking = !this.done && s.players.some((p) => this.near(p, s));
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
    return [...this.steps, ANUBIS.landing];
  }
  get steps() {
    return ANUBIS.steps.flatMap((step, i) => {
      const progress = Math.max(0, Math.min(1, this.gateProgress * 1.6 - i * 0.2));
      return progress > 0 ? [{ ...step, w: step.w * progress }] : [];
    });
  }
}
export function drawAnubisSpeech(ctx, s) {
  if (!s.scales?.speaking || s.panel?.visible) return;
  drawSpeechBubble(
    ctx,
    s.camera.point({ x: ANUBIS.statue.x - 20, y: 2330, w: 40, h: 20 }),
    'Alleen wie in balans is, mag mij passeren…',
    1,
    { width: 1200, height: 660 },
    { pointer: true },
  );
}
export function drawAnubisWorld(ctx, s) {
  const task = s.scales;
  if (!task) return;
  const statue = ANUBIS.statue,
    r = ANUBIS.interaction;
  ctx.save();
  ctx.fillStyle = '#18221b44';
  ctx.beginPath();
  ctx.ellipse(statue.x, 2600, 68, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  s.assets.sandstone(ctx, statue.x - 58, 2585, 116, 15, true);
  s.assets.anubis(ctx, statue.x, 2585, 158, 280);
  const scale = 0.4;
  ctx.save();
  ctx.translate(r.x + r.w / 2 - 480 * scale, 2600 - 444 * scale);
  ctx.scale(scale, scale);
  drawBalance(ctx, task.panel?.balance.angle ?? 0, task.done ? 1 : 0);
  s.assets.glyph(ctx, 480, 302, 'ankh', '#ebc774', 31);
  ctx.restore();
  for (const step of task.steps) {
    ctx.fillStyle = '#171a1966';
    ctx.fillRect(step.x + 5, step.y + step.h, step.w, 6);
    s.assets.sandstone(ctx, step.x, step.y, step.w, step.h, true);
  }
  const door = ANUBIS.upperDoor;
  ctx.fillStyle = '#121719';
  ctx.fillRect(door.x, door.y, door.w, door.h);
  s.assets.sandstone(ctx, door.x - 14, door.y, 14, door.h);
  s.assets.sandstone(ctx, door.x + door.w, door.y, 14, door.h);
  s.assets.sandstone(ctx, door.x - 18, door.y - 18, door.w + 36, 18, true);
  const landing = ANUBIS.landing;
  s.assets.sandstone(ctx, landing.x, landing.y, landing.w, landing.h, true);
  s.assets.glyph(
    ctx,
    door.x + door.w / 2,
    door.y - 44,
    'eye',
    task.upperDoorActivated ? '#f3d488' : '#635941',
    30,
  );
  if (task.gateProgress > 0 && task.gateProgress < 1 && !s.motion?.matches) {
    ctx.fillStyle = '#f0d7a399';
    for (const step of task.steps)
      for (let i = 0; i < 5; i++) {
        const t = (s.time * 1.1 + i * 0.17) % 1;
        ctx.fillRect(step.x + step.w - 8 + i * 3, step.y + step.h + t * 20, 2, 2);
      }
  }
  ctx.restore();
}
