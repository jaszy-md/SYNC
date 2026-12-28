import { GLYPH, choiceConfirmRect, doorSymbolPoint } from './entranceGlyph.js';
import { ENTRANCE as E } from './foundationLayout.js';
import { ENTRANCE_SYMBOLS } from './entranceSymbols.js';
import { controllerButtons } from '../../core/input.js';
import { drawEntrancePhoto } from './entrancePhotoAssets.js';
import { drawEntranceSymbol } from './entranceSymbols.js';

export function drawDoorChoice(ctx, s) {
  const p = s.entrance.glyph,
    d = E.gate;
  if (!p.visible || p.phase !== 'choose') return;
  const point = doorSymbolPoint(p.choiceCursor),
    button = choiceConfirmRect();
  ctx.save();
  ctx.shadowColor = '#e1bb62';
  ctx.shadowBlur = 9;
  drawEntranceSymbol(
    ctx,
    ENTRANCE_SYMBOLS[p.choiceCursor].id,
    point.x,
    point.y,
    28,
    '#ffe0a0',
    true,
  );
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#e2bc6e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(point.x - 10, point.y + 18);
  ctx.quadraticCurveTo(point.x, point.y + 21, point.x + 10, point.y + 18);
  ctx.stroke();
  ctx.fillStyle = '#f0d291';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('KIES', button.x + button.w / 2, button.y + 16);
  ctx.beginPath();
  ctx.moveTo(d.x + 8, button.y + 8);
  ctx.lineTo(d.x + 15, button.y + 12);
  ctx.lineTo(d.x + 8, button.y + 16);
  ctx.moveTo(d.x + d.w - 8, button.y + 8);
  ctx.lineTo(d.x + d.w - 15, button.y + 12);
  ctx.lineTo(d.x + d.w - 8, button.y + 16);
  ctx.stroke();
  const key =
    p.method?.type === 'controller'
      ? controllerButtons(p.method.controllerId).jump
      : p.method?.layout
        ? 'ENTER'
        : 'E';
  ctx.font = '8px Georgia, serif';
  ctx.fillText('← → · ' + key, d.x + d.w / 2, button.y + 29);
  ctx.restore();
}
function drawStoneCover(ctx, p) {
  const b = GLYPH.board,
    c = b.cell,
    breaking = p.phase === 'slide' && p.revealAge > 0;
  const split = breaking ? 2 : 1,
    columns = 3 * split,
    piece = c / split,
    reduced = p.stage?.motion?.matches;
  for (let i = 0; i < columns * columns; i++) {
    const row = Math.floor(i / columns),
      col = i % columns,
      tileRow = Math.floor(row / split),
      tileCol = Math.floor(col / split);
    const age = p.phase === 'choose' ? 0 : p.revealAge;
    const t = Math.max(
      0,
      Math.min(1, (age - tileCol * 0.07 - tileRow * 0.045 - (i % 4) * 0.018) / 0.72),
    );
    if (t === 1) continue;
    ctx.save();
    ctx.globalAlpha *= 1 - t;
    ctx.translate(
      b.x + (col + 0.5) * piece + (reduced ? 0 : Math.sin(i * 2.7) * t * 23),
      b.y + (row + 0.5) * piece + (reduced ? 0 : t * t * 76),
    );
    ctx.rotate(reduced ? 0 : Math.sin(i + 1) * t * 0.25);
    ctx.fillStyle = '#74684b';
    ctx.shadowColor = '#17201a';
    ctx.shadowBlur = 4;
    ctx.fillRect(-piece / 2, -piece / 2, piece, piece);
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.rect(-piece / 2 + 1, -piece / 2 + 1, piece - 2, piece - 2);
    ctx.clip();
    ctx.filter = 'grayscale(.85) sepia(.35) brightness(.65)';
    drawEntrancePhoto(
      ctx,
      ENTRANCE_SYMBOLS[(tileRow + tileCol) % 3].id,
      1.5 * c - (col + 0.5) * piece,
      1.5 * c - (row + 0.5) * piece,
      c * 3,
    );
    ctx.filter = 'none';
    ctx.strokeStyle = '#b49b65';
    ctx.lineWidth = 2;
    ctx.strokeRect(-piece / 2 + 1, -piece / 2 + 1, piece - 2, piece - 2);
    ctx.restore();
  }
  if (!reduced && p.phase === 'slide' && p.revealAge < GLYPH.revealDuration) {
    ctx.save();
    ctx.fillStyle = '#c9b380';
    for (let i = 0; i < 30; i++) {
      const t = Math.max(0, (p.revealAge - (i % 9) * 0.035) / 0.9);
      if (t <= 0 || t >= 1) continue;
      ctx.globalAlpha = 1 - t;
      ctx.fillRect(
        b.x + ((i * 29) % (c * 3)) + Math.sin(i) * t * 18,
        b.y + (i % 3) * c + t * t * 125,
        2 + (i % 3),
        2 + (i % 2),
      );
    }
    ctx.restore();
  }
}
export function drawEntranceGlyph(ctx, s) {
  const p = s.entrance.glyph,
    f = GLYPH.frame,
    b = GLYPH.board;
  ctx.save();
  s.assets.sandstone(ctx, f.x - 6, f.y - 6, f.w + 12, f.h + 12);
  ctx.fillStyle = '#756342';
  ctx.fillRect(f.x, f.y, f.w, f.h);
  ctx.strokeStyle = p.solved ? '#a6f2d5' : p.powered ? '#64c9d4' : '#857444';
  ctx.lineWidth = 2;
  ctx.strokeRect(f.x + 3, f.y + 3, f.w - 6, f.h - 6);
  ctx.fillStyle = '#d5cc9f';
  ctx.font = '11px monospace';
  ctx.textAlign = 'center';
  if (p.phase === 'slide') {
    drawEntrancePhoto(ctx, ENTRANCE_SYMBOLS[p.selected].id, f.x + 30, f.y + 29, 36);
    ctx.fillText(ENTRANCE_SYMBOLS[p.selected].name.toUpperCase(), f.x + 110, f.y + 34);
  } else ctx.fillText('VERSTEEND RELIËF', f.x + f.w / 2, f.y + 34);
  ctx.fillStyle = '#5c4d34';
  ctx.fillRect(b.x, b.y, b.cell * 3, b.cell * 3);
  const symbol = ENTRANCE_SYMBOLS[p.selected];
  const tile = (
    value,
    index,
    x = b.x + (index % 3) * b.cell,
    y = b.y + Math.floor(index / 3) * b.cell,
  ) => {
    if (value === 8 && !p.solved) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 1, y + 1, b.cell - 2, b.cell - 2);
    ctx.clip();
    ctx.fillStyle = p.solved ? '#667458' : '#877549';
    ctx.fillRect(x, y, b.cell, b.cell);
    ctx.translate(x - (value % 3) * b.cell, y - Math.floor(value / 3) * b.cell);
    if (p.solved) {
      ctx.shadowColor = '#9ceac4';
      ctx.shadowBlur = 12;
    }
    drawEntrancePhoto(ctx, symbol.id, b.cell * 1.5, b.cell * 1.5, b.cell * 3);
    ctx.restore();
    ctx.strokeStyle = '#c8ad66';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 1.5, y + 1.5, b.cell - 3, b.cell - 3);
  };
  if (p.phase === 'slide')
    p.tiles.forEach((v, i) => {
      if (!p.slide || v !== p.slide.value) tile(v, i);
    });
  if (p.phase === 'slide' && p.slide) {
    const a = p.slide,
      t = Math.min(1, a.age / 0.18),
      ease = t * t * (3 - 2 * t);
    tile(
      a.value,
      a.to,
      b.x + ((a.from % 3) * (1 - ease) + (a.to % 3) * ease) * b.cell,
      b.y + (Math.floor(a.from / 3) * (1 - ease) + Math.floor(a.to / 3) * ease) * b.cell,
    );
  }
  if (p.phase === 'slide' && !p.powered && !p.solved)
    drawStoneCover(ctx, { ...p, phase: 'choose', revealAge: 0 });
  else if (p.phase === 'choose' || p.revealAge < GLYPH.revealDuration) drawStoneCover(ctx, p);
  if (p.phase === 'slide' && p.revealAge >= GLYPH.revealDuration && p.visible && !p.solved) {
    ctx.strokeStyle = p.error > 0 ? '#e98d68' : '#dfc483';
    ctx.lineWidth = 2;
    ctx.strokeRect(
      b.x + (p.cursor % 3) * b.cell + 3,
      b.y + Math.floor(p.cursor / 3) * b.cell + 3,
      b.cell - 6,
      b.cell - 6,
    );
  }
  const barY = b.y + b.cell * 3 + 9;
  ctx.fillStyle = '#5b472d';
  ctx.fillRect(b.x, barY, b.cell * 3, 6);
  ctx.fillStyle = p.solved ? '#a1edc8' : '#69cdd7';
  ctx.fillRect(b.x, barY, b.cell * 3 * (p.solved ? 1 : p.charge), 6);
  const primary =
    p.method?.type === 'controller'
      ? controllerButtons(p.method.controllerId).jump
      : p.method?.layout
        ? 'ENTER'
        : 'E';
  ctx.fillStyle = '#d5cc9f';
  ctx.font = '9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    p.solved
      ? 'ZEGEL GEOPEND'
      : p.visible
        ? p.phase === 'choose'
          ? 'KEUZE OP DE DEUR'
          : `${primary} SCHUIF · TERUG: KEUZE`
        : p.engaged
          ? 'POMP DE HENDEL · PAUZE'
          : 'DRIE TEKENS · ÉÉN DOORGANG',
    f.x + f.w / 2,
    f.y + 251,
  );
  ctx.restore();
  if (p.busy) {
    const m = s.players[1].inputMethod,
      pump =
        m?.type === 'controller'
          ? controllerButtons(m.controllerId).west
          : m?.layout === 0
            ? 'E'
            : 'ENTER';
    ctx.save();
    ctx.fillStyle = '#153038';
    ctx.fillRect(E.lever.x - 25, 2507, 100, 20);
    ctx.fillStyle = '#a1e4e6';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${pump} · POMP`, E.lever.x + 25, 2521);
    ctx.restore();
  }
}
