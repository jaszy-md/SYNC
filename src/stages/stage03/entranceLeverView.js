import { ENTRANCE as E } from './foundationLayout.js';
import { GLYPH } from './entranceGlyph.js';
import { inReach } from '../../shared/gate/forgottenGate.js';
export function leverNeedsHelp(s) {
  const g = s.entrance.glyph,
    p = s.players[0];
  return (
    s.scene === 'exterior' &&
    s.powers.granted &&
    !s.energy.locked &&
    !s.entrance.done &&
    !g.solved &&
    !s.entrance.failure &&
    !s.respawns[0]?.active &&
    g.charge < 0.7 &&
    (g.near(s) || inReach(p, GLYPH.frame, 35))
  );
}
export function drawEntranceLever(ctx, s) {
  const g = s.entrance.glyph,
    x = E.lever.x + 19,
    needs = leverNeedsHelp(s);
  const pulse = s.motion?.matches ? 0.7 : 0.55 + Math.sin(s.time * 4.5) * 0.25;
  ctx.save();
  if (needs || g.charge > 0) {
    const light = ctx.createRadialGradient(x, 2552, 5, x, 2552, 65);
    light.addColorStop(0, `rgba(120,216,207,${needs ? pulse * 0.46 : 0.18})`);
    light.addColorStop(1, '#91e0c800');
    ctx.fillStyle = light;
    ctx.fillRect(x - 65, 2487, 130, 130);
  }
  s.assets.sandstone(ctx, x - 28, 2580, 56, 20);
  ctx.strokeStyle = '#e3c778';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 22, 2584, 44, 12);
  ctx.fillStyle = '#59482d';
  ctx.beginPath();
  ctx.arc(x, 2579, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9a65a';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 10, 2579 + Math.sin(a) * 10);
    ctx.lineTo(x + Math.cos(a) * 16, 2579 + Math.sin(a) * 16);
    ctx.stroke();
  }
  ctx.translate(x, 2579);
  ctx.rotate(-0.35 + g.charge * 0.8);
  ctx.strokeStyle = '#4b3b26';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -39);
  ctx.stroke();
  ctx.strokeStyle = '#d7b86c';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = '#f0d998';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-2, -5);
  ctx.lineTo(-2, -35);
  ctx.stroke();
  for (const y of [-12, -18, -24]) {
    ctx.strokeStyle = '#78603a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, y);
    ctx.lineTo(4, y);
    ctx.stroke();
  }
  if (needs) {
    ctx.shadowColor = '#9ce1d2';
    ctx.shadowBlur = 15 * pulse;
  }
  const gem = ctx.createLinearGradient(-10, -52, 10, -32);
  gem.addColorStop(0, '#cdf1da');
  gem.addColorStop(0.4, '#61bfb5');
  gem.addColorStop(1, '#2d6d72');
  ctx.fillStyle = gem;
  ctx.strokeStyle = '#dec67c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -54);
  ctx.lineTo(12, -44);
  ctx.lineTo(7, -33);
  ctx.lineTo(-7, -33);
  ctx.lineTo(-12, -44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#d4eee2';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.lineTo(-3, -43);
  ctx.lineTo(0, -34);
  ctx.moveTo(-3, -43);
  ctx.lineTo(10, -44);
  ctx.stroke();
  ctx.restore();
}
