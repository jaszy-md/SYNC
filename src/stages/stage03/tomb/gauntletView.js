// The Relic Gauntlet from Level 5: dark blue plates, gold bands and a teal gem.
// Drawn around the wrist, fingers to the right, about 26 units long.
export function drawGauntlet(ctx, scale = 1) {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#111a2c';
  const plate = (x, y, w, h, color, r = 2) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();
  };
  plate(-13, -7, 12, 14, '#24406b');
  plate(-13, -7, 3, 14, '#d5a94c', 1);
  plate(-5, -8, 4, 16, '#d5a94c', 1);
  plate(-1, -7, 9, 13, '#2f5488', 3);
  for (let i = 0; i < 3; i++) plate(7, -6 + i * 4, 7, 4, i % 2 ? '#24406b' : '#3a639b', 2);
  plate(0, 5, 8, 4, '#24406b', 2);
  ctx.fillStyle = '#4ff0dc';
  ctx.shadowColor = '#4ff0dc';
  ctx.shadowBlur = 7;
  ctx.beginPath();
  ctx.moveTo(3, -5);
  ctx.lineTo(7, -1);
  ctx.lineTo(3, 3);
  ctx.lineTo(-1, -1);
  ctx.fill();
  ctx.restore();
}
export const gauntletHand = (p) => ({ x: p.x + p.w / 2 + p.facing * 12, y: p.y + 33 });
