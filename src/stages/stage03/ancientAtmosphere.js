import { polygon } from './egyptAssets.js';
export function drawAncientAtmosphere(ctx, s) {
  const t = s.motion?.matches ? 0 : s.time;
  for (const y of [900, 1400, 1880, 2380, 2800]) {
    polygon(
      ctx,
      [
        [380, y - 180],
        [400, y - 180],
        [600, y + 200],
        [270, y + 200],
      ],
      '#e9d4a20d',
    );
    ctx.strokeStyle = '#c9bf9266';
    ctx.lineWidth = 1;
    for (const x of [180, 940]) {
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(i * 0.32) * 100, y + Math.sin(i * 0.32) * 100);
        ctx.stroke();
      }
      for (let r = 20; r < 100; r += 20) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 1.3);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = '#110d0b';
    ctx.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      const x = 120 + ((i * 157) % 980);
      ctx.beginPath();
      ctx.moveTo(x, y - 20);
      ctx.lineTo(x - 13, y + 2);
      ctx.lineTo(x + 3, y + 12);
      ctx.lineTo(x - 10, y + 28);
      ctx.stroke();
    }
  }
  for (const [x, y] of [
    [110, 2475],
    [150, 2995],
    [790, 1675],
    [500, 2115],
    [870, 755],
  ]) {
    polygon(
      ctx,
      [
        [x - 50, y],
        [x - 8, y - 18],
        [x + 65, y],
      ],
      '#ac854b',
    );
    ctx.strokeStyle = '#cab990';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 10, y - 8);
    ctx.lineTo(x + 48, y - 15);
    ctx.moveTo(x + 10, y - 15);
    ctx.lineTo(x + 43, y - 5);
    ctx.stroke();
    ctx.fillStyle = '#ddcda2';
    ctx.beginPath();
    ctx.ellipse(x - 12, y - 10, 9, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#262621';
    ctx.fillRect(x - 16, y - 13, 3, 3);
    ctx.fillRect(x - 10, y - 13, 3, 3);
  }
  for (const [x, y] of [
    [150, 1670],
    [730, 1670],
    [740, 750],
  ]) {
    s.assets.sandstone(ctx, x, y - 95, 46, 95);
    s.assets.glyph(ctx, x + 23, y - 62, 'ankh', '#a28f58');
    ctx.strokeStyle = '#322b21';
    ctx.beginPath();
    ctx.moveTo(x + 10, y - 90);
    ctx.lineTo(x + 31, y - 60);
    ctx.lineTo(x + 12, y - 41);
    ctx.stroke();
  }
  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = i % 3 ? '#d9b67035' : '#c5ecdb33';
    ctx.fillRect(100 + ((i * 137 + t * 3) % 1000), 600 + ((i * 181 + t * 4) % 2300), 1, 1);
  }
}
