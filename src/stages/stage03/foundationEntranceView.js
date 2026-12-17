import { drawDoorway } from './pyramidDoorway.js';
import { ENTRANCE as E } from './foundationLayout.js';
import { drawEntranceGlyph, drawDoorChoice } from './entranceGlyphView.js';
import { ENTRANCE_SYMBOLS, drawEntranceSymbol } from './entranceSymbols.js';
import { doorSymbolPoint } from './entranceGlyph.js';
function drawWheelLock(ctx, e, x) {
  if (e.done || e.glyph.solvedAge > 0.6) return;
  const t = e.glyph.solved ? Math.min(1, e.glyph.solvedAge / 0.6) : 0;
  ctx.save();
  ctx.globalAlpha = 1 - t;
  ctx.translate(x, 2500 + t * t * 32);
  ctx.rotate(t * 0.3);
  ctx.strokeStyle = '#52462f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-20, -14);
  ctx.lineTo(20, 14);
  ctx.moveTo(20, -14);
  ctx.lineTo(-20, 14);
  ctx.stroke();
  ctx.strokeStyle = '#baa06c';
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 3]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#d5b66e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -6, 7, Math.PI, 0);
  ctx.lineTo(7, 3);
  ctx.moveTo(-7, -6);
  ctx.lineTo(-7, 3);
  ctx.stroke();
  ctx.fillStyle = '#98723b';
  ctx.strokeStyle = '#ddbc73';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-10, 1);
  ctx.lineTo(10, 1);
  ctx.lineTo(11, 17);
  ctx.lineTo(0, 21);
  ctx.lineTo(-11, 17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3f382b';
  ctx.beginPath();
  ctx.arc(0, 8, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-1, 8, 2, 7);
  ctx.restore();
}
export function drawEntrance(ctx, s) {
  const a = s.assets,
    e = s.entrance,
    d = E.gate;
  const gate = { ...d, y: d.y - e.progress * (d.h + 18) };
  drawDoorway(ctx, s, d);
  for (const x of [d.x - 18, d.x + d.w]) a.sandstone(ctx, x, d.y - 2, 18, d.h + 2, true);
  a.sandstone(ctx, E.roof.x, E.roof.y, E.roof.w, E.roof.h, true);
  ctx.fillStyle = '#33646a';
  ctx.fillRect(E.roof.x + 12, E.roof.y + 7, E.roof.w - 24, 6);
  a.sandstone(ctx, gate.x, gate.y, gate.w, gate.h);
  ENTRANCE_SYMBOLS.forEach((symbol, i) => {
    const active = e.glyph.solved && symbol.id === 'hare';
    ctx.save();
    ctx.globalAlpha = active ? 1 : 0.75;
    if (active) {
      ctx.shadowColor = '#9ceac4';
      ctx.shadowBlur = 15;
    }
    drawEntranceSymbol(
      ctx,
      symbol.id,
      doorSymbolPoint(i).x,
      gate.y + 29,
      26,
      active ? '#b2f3cb' : '#dfc480',
      true,
    );
    ctx.restore();
  });
  const wheelX = E.wheel.x + E.wheel.w / 2,
    chainY = E.roof.y - 38,
    gateX = d.x + d.w / 2;
  ctx.save();
  ctx.strokeStyle = '#514c38';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(wheelX, 2558);
  ctx.lineTo(wheelX, chainY);
  ctx.lineTo(gateX, chainY);
  ctx.lineTo(gateX, gate.y + 5);
  ctx.stroke();
  ctx.strokeStyle = '#dbc17b';
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 5]);
  ctx.lineDashOffset = -e.progress * 200;
  ctx.stroke();
  ctx.restore();
  for (const x of [wheelX, gateX]) {
    ctx.fillStyle = '#514f3d';
    ctx.strokeStyle = '#ccb577';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, chainY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  a.sandstone(ctx, E.wheel.x - 6, 2580, 62, 20);
  a.sandstone(ctx, E.lever.x - 6, 2580, 50, 20);
  ctx.save();
  ctx.translate(wheelX, 2564);
  ctx.rotate(e.progress * 15);
  if (e.glyph.solved && !e.done) {
    ctx.shadowColor = '#f9d482';
    ctx.shadowBlur = 12;
  }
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
  drawWheelLock(ctx, e, wheelX);
  ctx.save();
  ctx.translate(E.lever.x + 19, 2580);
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
  if (e.moving) {
    ctx.fillStyle = '#eed39899';
    for (let i = 0; i < 20; i++) {
      const life = (s.time * 0.8 + i * 0.127) % 1;
      ctx.fillRect(d.x + ((i * 29) % d.w), d.y + life * d.h, 2, 3);
    }
  }
  drawEntranceGlyph(ctx, s);
  drawDoorChoice(ctx, s);
}
