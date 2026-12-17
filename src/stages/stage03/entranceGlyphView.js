import { GLYPH } from './entranceGlyph.js';
import { controllerButtons } from '../../core/input.js';

function horus(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 100, size / 100);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6, 43);
  ctx.bezierCurveTo(25, 19, 66, 21, 94, 43);
  ctx.moveTo(6, 50);
  ctx.bezierCurveTo(27, 28, 69, 28, 94, 50);
  ctx.bezierCurveTo(69, 73, 28, 73, 6, 50);
  ctx.moveTo(48, 68);
  ctx.lineTo(42, 91);
  ctx.lineTo(26, 84);
  ctx.moveTo(64, 65);
  ctx.bezierCurveTo(91, 70, 91, 93, 76, 88);
  ctx.moveTo(8, 12);
  ctx.lineTo(26, 12);
  ctx.lineTo(26, 19);
  ctx.moveTo(43, 10);
  ctx.lineTo(43, 17);
  ctx.lineTo(57, 17);
  ctx.moveTo(75, 12);
  ctx.lineTo(91, 12);
  ctx.lineTo(91, 23);
  ctx.moveTo(7, 76);
  ctx.lineTo(15, 76);
  ctx.lineTo(15, 92);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(50, 50, 11, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawEntranceGlyph(ctx, s) {
  const p = s.entrance.glyph,
    open = p.visible,
    solved = p.solved;
  ctx.save();
  // The inactive carving stays small; opening reveals a panel built into this wall.
  if (!open) {
    ctx.translate(690, 2468);
    ctx.scale(0.58, 0.58);
    ctx.translate(-GLYPH.frame.x, -GLYPH.frame.y);
  }
  const f = GLYPH.frame,
    b = GLYPH.board;
  s.assets.sandstone(ctx, f.x - 5, f.y - 5, f.w + 10, f.h + 10);
  ctx.fillStyle = '#262c26';
  ctx.fillRect(f.x, f.y, f.w, f.h);
  ctx.strokeStyle = solved ? '#a6f2d5' : p.charge > 0 ? '#64c9d4' : '#857444';
  ctx.lineWidth = 2;
  ctx.strokeRect(f.x + 3, f.y + 3, f.w - 6, f.h - 6);
  horus(ctx, f.x + f.w / 2, f.y + 18, 27, solved ? '#9cf0d1' : '#c3ac6c');
  if (solved) {
    ctx.shadowColor = '#9ceac4';
    ctx.shadowBlur = 15;
  }
  ctx.fillStyle = '#111f21';
  ctx.fillRect(b.x, b.y, b.cell * 3, b.cell * 3);
  const tile = (
    value,
    index,
    x = b.x + (index % 3) * b.cell,
    y = b.y + Math.floor(index / 3) * b.cell,
  ) => {
    if (value === 8 && !solved) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 1, y + 1, b.cell - 2, b.cell - 2);
    ctx.clip();
    ctx.fillStyle = solved ? '#667458' : '#877549';
    ctx.fillRect(x, y, b.cell, b.cell);
    // Clip one ninth of the same continuous eye relief into each movable stone.
    ctx.translate(x - (value % 3) * b.cell, y - Math.floor(value / 3) * b.cell);
    horus(ctx, b.cell * 1.5, b.cell * 1.5, b.cell * 2.8, solved ? '#bcffe2' : '#ecd297');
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
  if (open && !solved) {
    ctx.strokeStyle = p.error > 0 ? '#e98d68' : '#90e3e5';
    ctx.lineWidth = 2;
    ctx.strokeRect(
      b.x + (p.cursor % 3) * b.cell + 3,
      b.y + Math.floor(p.cursor / 3) * b.cell + 3,
      b.cell - 6,
      b.cell - 6,
    );
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#152528';
  ctx.fillRect(b.x, b.y + 116, 108, 5);
  ctx.fillStyle = solved ? '#a1edc8' : '#69cdd7';
  ctx.fillRect(b.x, b.y + 116, 108 * (solved ? 1 : p.charge), 5);
  ctx.font = '7px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d5cc9f';
  ctx.fillText(
    solved
      ? 'ZEGEL HERSTELD'
      : open
        ? p.method?.type === 'controller'
          ? `STICK · ${controllerButtons(p.method.controllerId).jump} SCHUIVEN`
          : `${p.method?.layout ? 'PIJLEN · ENTER' : 'WASD · E'} SCHUIVEN`
        : 'OOG VAN HORUS',
    f.x + f.w / 2,
    f.y + 164,
  );
  ctx.restore();
  if (open) {
    const method = s.players[1].inputMethod;
    const pump =
      method?.type === 'controller'
        ? controllerButtons(method.controllerId).west
        : method?.layout === 0
          ? 'E'
          : 'ENTER';
    ctx.save();
    ctx.fillStyle = '#153038';
    ctx.fillRect(565, 2509, 90, 18);
    ctx.fillStyle = '#a1e4e6';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${pump} · POMP`, 610, 2522);
    ctx.restore();
  }
  if (!solved && p.charge > 0) {
    ctx.save();
    ctx.strokeStyle = '#72d5d9';
    ctx.globalAlpha = p.charge * 0.65;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(659, 2540);
    ctx.lineTo(681, 2540);
    ctx.lineTo(681, 2520);
    ctx.stroke();
    ctx.restore();
  }
}
