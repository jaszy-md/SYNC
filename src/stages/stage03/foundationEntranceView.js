import { drawDoorway } from './pyramidDoorway.js';
import { ENTRANCE as E } from './foundationLayout.js';
import { drawEntranceGlyph } from './entranceGlyphView.js';
export function drawEntrance(ctx, s) {
  const a = s.assets,
    e = s.entrance,
    t = s.motion?.matches ? 0 : s.time;
  const gate = { ...E.gate, y: E.gate.y - e.progress * (E.gate.h + 18) };
  // Masonry joins the relief to the doorway instead of leaving a floating panel.
  a.sandstone(ctx, 650, 2355, 152, 245);
  drawDoorway(ctx, s, E.gate);
  for (const x of [735, 842]) {
    a.sandstone(ctx, x, 2468, 17, 132, true);
    a.glyph(ctx, x + 8, 2506, 'ankh', '#987c43', 14);
  }
  a.sandstone(ctx, E.roof.x, E.roof.y, E.roof.w, E.roof.h, true);
  ctx.fillStyle = '#33646a';
  ctx.fillRect(690, 2457, 170, 6);
  a.sandstone(ctx, gate.x, gate.y, gate.w, gate.h);
  a.glyph(ctx, gate.x + gate.w / 2, gate.y + 48, 'eye', e.glyph.solved ? '#8ce9ca' : '#e3c88a', 36);
  ctx.save();
  ctx.strokeStyle = '#514c38';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(565, 2558);
  ctx.lineTo(565, 2415);
  ctx.lineTo(797, 2415);
  ctx.lineTo(797, gate.y + 5);
  ctx.stroke();
  ctx.strokeStyle = '#dbc17b';
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 5]);
  ctx.lineDashOffset = -e.progress * 200;
  ctx.stroke();
  ctx.restore();
  for (const [x, y] of [
    [565, 2415],
    [797, 2415],
  ]) {
    ctx.fillStyle = '#514f3d';
    ctx.strokeStyle = '#ccb577';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  a.sandstone(ctx, E.wheel.x - 6, 2580, 62, 20);
  a.sandstone(ctx, E.lever.x - 6, 2580, 50, 20);
  ctx.save();
  ctx.translate(565, 2564);
  if (e.glyph.solved && !e.done) {
    ctx.shadowColor = '#f9d482';
    ctx.shadowBlur = 12;
  }
  ctx.rotate(e.progress * 15);
  ctx.strokeStyle = e.activePlayers[1] ? '#ffcd79' : e.glyph.solved ? '#cfb371' : '#746a4f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 23, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(ang) * 21, Math.sin(ang) * 21);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.translate(659, 2580);
  ctx.rotate(-0.35 + e.glyph.charge * 0.8);
  ctx.strokeStyle = '#d5bc83';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -38);
  ctx.stroke();
  ctx.fillStyle = e.glyph.charge > 0 ? '#85e8e4' : '#528c8b';
  ctx.beginPath();
  ctx.arc(0, -38, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  for (const [id, r] of [E.lever, E.wheel].entries()) {
    ctx.strokeStyle = e.activePlayers[id] ? (id ? '#ffb347' : '#5fdcff') : '#887b54';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(
      r.x + r.w / 2,
      r.y + 25,
      32,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * (e.done ? 1 : e.activePlayers[id] ? 0.8 : 0.2),
    );
    ctx.stroke();
  }
  if (e.moving || (e.openedAt !== null && s.time - e.openedAt < 1)) {
    ctx.fillStyle = '#eed39899';
    for (let i = 0; i < 32; i++) {
      const life = (t * 0.8 + i * 0.127) % 1;
      ctx.globalAlpha = (1 - life) * 0.8;
      ctx.fillRect(
        742 + ((i * 29) % 110) + Math.sin(i) * life * 30,
        2470 + life * 105,
        2 + (i % 4),
        2 + (i % 3),
      );
    }
    ctx.globalAlpha = 1;
  }
  drawEntranceGlyph(ctx, s);
}
