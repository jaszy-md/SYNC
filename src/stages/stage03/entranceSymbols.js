// Meanings are the rules of this game, not a translation reference.
export const ENTRANCE_SYMBOLS = Object.freeze([
  { id: 'danger', glyph: '𓆗', name: 'Cobra' },
  { id: 'lock', glyph: '𓋩', name: 'Zegel' },
  { id: 'hare', glyph: '𓃹', name: 'Haas' },
]);

export function drawEntranceSymbol(ctx, id, x, y, size, color, literal = false) {
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 100, size / 100);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (literal) {
    ctx.font = '78px "Segoe UI Historic", "Noto Sans Egyptian Hieroglyphs", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ENTRANCE_SYMBOLS.find((s) => s.id === id).glyph, 50, 53);
  } else if (id === 'hare') {
    ctx.beginPath();
    ctx.moveTo(14, 77);
    ctx.bezierCurveTo(3, 62, 18, 44, 40, 47);
    ctx.bezierCurveTo(50, 45, 57, 51, 61, 57);
    ctx.lineTo(65, 44);
    ctx.bezierCurveTo(61, 27, 51, 7, 57, 5);
    ctx.bezierCurveTo(67, 3, 72, 29, 75, 37);
    ctx.bezierCurveTo(71, 12, 76, 3, 81, 5);
    ctx.bezierCurveTo(87, 8, 83, 31, 82, 39);
    ctx.bezierCurveTo(95, 40, 96, 55, 87, 59);
    ctx.lineTo(76, 60);
    ctx.lineTo(73, 77);
    ctx.lineTo(87, 80);
    ctx.lineTo(87, 86);
    ctx.lineTo(60, 86);
    ctx.lineTo(54, 74);
    ctx.bezierCurveTo(39, 81, 28, 84, 12, 85);
    ctx.lineTo(8, 80);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#4a452e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, 74);
    ctx.bezierCurveTo(17, 54, 49, 53, 49, 72);
    ctx.lineTo(31, 83);
    ctx.moveTo(61, 14);
    ctx.lineTo(73, 43);
    ctx.moveTo(79, 13);
    ctx.lineTo(78, 37);
    ctx.stroke();
    ctx.fillStyle = '#252b26';
    ctx.beginPath();
    ctx.arc(85, 47, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(12, 65, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'danger') {
    ctx.beginPath();
    ctx.moveTo(20, 88);
    ctx.bezierCurveTo(95, 97, 96, 77, 65, 74);
    ctx.bezierCurveTo(32, 70, 50, 59, 48, 53);
    ctx.bezierCurveTo(13, 50, 23, 10, 49, 9);
    ctx.bezierCurveTo(80, 10, 82, 44, 57, 52);
    ctx.bezierCurveTo(56, 69, 67, 61, 76, 64);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(34, 26);
    ctx.lineTo(51, 19);
    ctx.lineTo(63, 28);
    ctx.lineTo(58, 42);
    ctx.lineTo(43, 42);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#323a2e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(36, 31);
    ctx.lineTo(45, 34);
    ctx.moveTo(57, 31);
    ctx.lineTo(51, 34);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(48, 42);
    ctx.lineTo(48, 57);
    ctx.moveTo(48, 52);
    ctx.lineTo(41, 58);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(50, 32, 20, 23, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(32, 44);
    ctx.lineTo(68, 44);
    ctx.lineTo(70, 58);
    ctx.lineTo(30, 58);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(44, 59);
    ctx.lineTo(29, 91);
    ctx.lineTo(41, 86);
    ctx.moveTo(56, 59);
    ctx.lineTo(72, 91);
    ctx.lineTo(59, 86);
    ctx.moveTo(50, 12);
    ctx.lineTo(50, 39);
    ctx.stroke();
  }
  ctx.restore();
}
