import { GLYPH } from './entranceGlyph.js';
import { ENTRANCE as E } from './foundationLayout.js';
import { ENTRANCE_SYMBOLS } from './entranceSymbols.js';
import { controllerButtons } from '../../core/input.js';
import { drawEntrancePhoto } from './entrancePhotoAssets.js';
export function drawEntranceGlyph(ctx, s) {
  const p = s.entrance.glyph,
    f = GLYPH.frame,
    b = GLYPH.board;
  ctx.save();
  s.assets.sandstone(ctx, f.x - 6, f.y - 6, f.w + 12, f.h + 12);
  ctx.fillStyle = '#242d27';
  ctx.fillRect(f.x, f.y, f.w, f.h);
  ctx.strokeStyle = p.solved ? '#a6f2d5' : p.visible ? '#64c9d4' : '#857444';
  ctx.lineWidth = 2;
  ctx.strokeRect(f.x + 3, f.y + 3, f.w - 6, f.h - 6);
  ENTRANCE_SYMBOLS.forEach((v, i) => {
    const x = f.x + 39 + i * 60,
      active = p.phase === 'choose' ? p.choiceCursor === i : p.selected === i;
    if (p.visible && active) {
      ctx.fillStyle = '#46615a';
      ctx.fillRect(x - 25, f.y + 9, 50, 43);
      ctx.strokeStyle = '#89d7d2';
      ctx.strokeRect(x - 25, f.y + 9, 50, 43);
    }
    drawEntrancePhoto(ctx, v.id, x, f.y + 30, 35);
  });
  ctx.fillStyle = '#142121';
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
  p.tiles.forEach((v, i) => {
    if (!p.slide || v !== p.slide.value) tile(v, i);
  });
  if (p.slide) {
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
  if (p.visible && p.phase === 'choose') {
    ctx.fillStyle = '#0c191bd9';
    ctx.fillRect(b.x, b.y, b.cell * 3, b.cell * 3);
    drawEntrancePhoto(
      ctx,
      ENTRANCE_SYMBOLS[p.choiceCursor].id,
      b.x + b.cell * 1.5,
      b.y + b.cell * 1.3,
      108,
    );
    ctx.fillStyle = '#a5d9d7';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('KIES EEN TEKEN', f.x + f.w / 2, b.y + 145);
  } else if (p.visible && !p.solved) {
    ctx.strokeStyle = p.error > 0 ? '#e98d68' : '#90e3e5';
    ctx.lineWidth = 2;
    ctx.strokeRect(
      b.x + (p.cursor % 3) * b.cell + 3,
      b.y + Math.floor(p.cursor / 3) * b.cell + 3,
      b.cell - 6,
      b.cell - 6,
    );
  }
  const barY = b.y + b.cell * 3 + 9;
  ctx.fillStyle = '#152528';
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
          ? `← → · ${primary} KIEZEN`
          : `${primary} SCHUIF · TERUG: KEUZE`
        : 'DRIE TEKENS · ÉÉN DOORGANG',
    f.x + f.w / 2,
    f.y + 251,
  );
  ctx.restore();
  if (p.visible) {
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
