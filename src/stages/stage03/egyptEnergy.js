import { INTRO_TIMING } from '../../shared/powers/ancientEnergy.js';
import { INTRO_RUNES } from '../../shared/gate/gateLayout.js';
import { drawEnergyFlow } from '../../shared/gate/gateView.js';
import { gateSounds } from '../../shared/gate/gateAudio.js';
import { polygon } from './egyptAssets.js';
export const POWER_STONE = { x: 315, y: 2510, w: 100, h: 90 };
export const EGYPT_RECEPTION_END = INTRO_TIMING.grant + 5.2;
const sources = [
  { x: 330, y: 2538, w: 30, h: 46 },
  { x: 370, y: 2538, w: 30, h: 46 },
];
export class EgyptEnergy {
  state = 'dormant';
  elapsed = 0;
  grant(s) {
    this.grantedAt ??= s.time;
    s.powers.granted = true;
    s.players.forEach((p, id) => {
      p.egyptPower = s.powers.definitions[id].id;
    });
  }
  update(dt, s) {
    if (this.state === 'done') return;
    if (this.state === 'dormant') {
      if (
        s.time >= 3 ||
        s.players.some((p) => Math.abs(p.x + p.w / 2 - (POWER_STONE.x + 50)) < 85)
      ) {
        this.state = 'channel';
        const sorted = [...s.players].sort((a, b) => a.x - b.x);
        const center = Math.max(210, Math.min(1210, (sorted[0].x + sorted[1].x) / 2));
        this.spreadTargets = s.players.map((p) => p.x);
        if (sorted[1].x - sorted[0].x < 220) {
          this.spreadTargets[sorted[0].id] = center - 110;
          this.spreadTargets[sorted[1].id] = center + 110;
        }
        s.say(0, 'Die steen... er stroomt energie naar ons toe!');
        gateSounds.magic();
      }
      return;
    }
    const before = this.elapsed;
    this.elapsed += dt;
    if (before < INTRO_TIMING.grant && this.elapsed >= INTRO_TIMING.grant) {
      this.grant(s);
      s.talk = null;
      s.talkQueue = [];
      s.talkUntil = 0;
      gateSounds.magic();
    }
    if (this.elapsed >= EGYPT_RECEPTION_END) this.state = 'done';
  }
  get locked() {
    return this.state === 'channel';
  }
  get receptionActive() {
    return this.state === 'channel' && this.elapsed >= INTRO_TIMING.grant;
  }
  introMove(p) {
    const target = this.spreadTargets?.[p.id] ?? p.x;
    return this.elapsed < 1.5 && p.grounded && Math.abs(target - p.x) > 2
      ? Math.sign(target - p.x)
      : 0;
  }
}
export function drawPowerStone(ctx, s) {
  const r = POWER_STONE,
    t = s.motion?.matches ? 0 : s.time;
  const glow =
    s.energy.state === 'channel'
      ? Math.min(1, s.energy.elapsed / INTRO_TIMING.beam)
      : s.powers.granted
        ? 0.55
        : 0.15;
  const halo = ctx.createRadialGradient(r.x + 50, r.y + 45, 5, r.x + 50, r.y + 45, 110);
  halo.addColorStop(0, '#83dacb55');
  halo.addColorStop(1, '#83dacb00');
  ctx.fillStyle = halo;
  ctx.fillRect(r.x - 70, r.y - 75, 240, 240);
  polygon(
    ctx,
    [
      [r.x, r.y + r.h],
      [r.x + 4, r.y + 23],
      [r.x + 28, r.y],
      [r.x + 75, r.y + 5],
      [r.x + 98, r.y + 28],
      [r.x + 100, r.y + 90],
    ],
    '#746951',
    '#c1ae7c',
  );
  ctx.strokeStyle = '#b49c6944';
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + 30 + i * 12);
    ctx.lineTo(r.x + 93, r.y + 30 + i * 12);
    ctx.stroke();
  }
  for (let id = 0; id < 2; id++) {
    const p = s.powers.definitions[id],
      source = sources[id];
    ctx.save();
    ctx.shadowColor = p.color;
    ctx.shadowBlur = glow * 20;
    ctx.globalAlpha = 0.5 + glow * 0.5;
    s.assets.glyph(ctx, source.x + 15, source.y + 20, p.symbol, p.color, 26);
    ctx.restore();
  }
  if (s.powers.granted) {
    ctx.strokeStyle = '#e2d59a88';
    ctx.beginPath();
    ctx.ellipse(r.x + 50, r.y + 90, 61, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (!s.motion?.matches && s.energy.state === 'channel') {
    ctx.fillStyle = '#b4efe5';
    for (let i = 0; i < 12; i++)
      ctx.fillRect(r.x + 50 + Math.sin(t * 2 + i) * 60, r.y + 70 - ((t * 28 + i * 17) % 90), 2, 2);
  }
}
export function drawEgyptEnergy(ctx, s) {
  // Reuse Stage 02's beams, traveling motes and grant burst unchanged. Translate each
  // source/player pair into its local coordinates rather than modifying shared geometry.
  sources.forEach((source, id) => {
    const original = INTRO_RUNES[id],
      dx = source.x - original.x,
      dy = source.y - original.y;
    const proxies = [null, null],
      p = s.players[id];
    proxies[id] = { ...p, x: p.x - dx, y: p.y - dy };
    ctx.save();
    ctx.translate(dx, dy);
    drawEnergyFlow(ctx, s.energy, proxies, !!s.motion?.matches);
    ctx.restore();
  });
}
