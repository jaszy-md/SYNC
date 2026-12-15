// Canvas fallback assets are isolated here. Supply image renderers through
// Stage3's assets option later; hitboxes and puzzle logic remain unchanged.
export function polygon(ctx, points, fill, stroke) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}
export function sandstone(ctx, x, y, w, h, light = false) {
  ctx.fillStyle = light ? '#e5c76f' : '#9d833c';
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#352e2480';
  for (let row = 0; row < h / 32; row++) {
    ctx.beginPath();
    ctx.moveTo(x, y + row * 32);
    ctx.lineTo(x + w, y + row * 32);
    ctx.stroke();
    for (let col = -1; col < w / 70 + 1; col++) {
      const bx = x + col * 70 + (row % 2) * 35;
      ctx.beginPath();
      ctx.moveTo(bx, y + row * 32);
      ctx.lineTo(bx, y + row * 32 + 32);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffe0a32a';
  ctx.fillRect(x, y, w, 3);
  ctx.restore();
}
export function glyph(ctx, x, y, symbol, color = '#d1b573', size = 22) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  if (symbol === 'sun') {
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillRect(-2, -2, 4, 4);
  } else if (symbol === 'wave') {
    for (let j = -1; j < 2; j++) {
      ctx.beginPath();
      ctx.moveTo(-size / 2, j * 6);
      ctx.lineTo(-size / 6, j * 6 - 4);
      ctx.lineTo(size / 6, j * 6);
      ctx.lineTo(size / 2, j * 6 - 4);
      ctx.stroke();
    }
  } else if (symbol === 'eye') {
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.5, size * 0.23, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(-5, 14);
    ctx.stroke();
  } else if (symbol === 'scarab') {
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.22, size * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-size * 0.2, i * 7);
      ctx.lineTo(-size * 0.5, i * 10);
      ctx.moveTo(size * 0.2, i * 7);
      ctx.lineTo(size * 0.5, i * 10);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.3);
    ctx.lineTo(0, size * 0.3);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, -7, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(0, 15);
    ctx.moveTo(-9, 3);
    ctx.lineTo(9, 3);
    ctx.stroke();
  }
  ctx.restore();
}
export function pyramid(ctx) {
  polygon(
    ctx,
    [
      [520, 580],
      [864, 110],
      [1200, 580],
    ],
    '#c5a36d',
    '#6d5035',
  );
  polygon(
    ctx,
    [
      [864, 110],
      [940, 580],
      [1200, 580],
    ],
    '#8f6c43',
  );
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(520, 580);
  ctx.lineTo(864, 110);
  ctx.lineTo(1200, 580);
  ctx.clip();
  for (let y = 150; y < 580; y += 22) {
    ctx.strokeStyle = '#65472b55';
    ctx.beginPath();
    ctx.moveTo(500, y);
    ctx.lineTo(1200, y);
    ctx.stroke();
    for (let x = 510; x < 1200; x += 50) {
      ctx.beginPath();
      ctx.moveTo(x + (y % 44 ? 25 : 0), y);
      ctx.lineTo(x + (y % 44 ? 25 : 0), y + 22);
      ctx.stroke();
    }
  }
  ctx.restore();
}
export function torch(ctx, x, y, time) {
  ctx.fillStyle = '#33271e';
  ctx.fillRect(x - 4, y, 8, 35);
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 100);
  glow.addColorStop(0, '#ffb74355');
  glow.addColorStop(1, '#ffb74300');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 100, y - 100, 200, 200);
  polygon(
    ctx,
    [
      [x - 9, y],
      [x - 4, y - 15],
      [x + Math.sin(time * 7) * 4, y - 27],
      [x + 9, y],
    ],
    '#fbc45e',
  );
  polygon(
    ctx,
    [
      [x - 4, y],
      [x, y - 16],
      [x + 4, y],
    ],
    '#fff1ba',
  );
}
export function statue(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Jackal guardian: carved ears, muzzle, crossed arms and a stepped plinth.
  sandstone(ctx, -42, -12, 84, 12);
  sandstone(ctx, -34, -23, 68, 11, true);
  polygon(
    ctx,
    [
      [-25, -24],
      [-20, -96],
      [-10, -118],
      [12, -118],
      [28, -92],
      [30, -24],
    ],
    '#403c32',
    '#a08b60',
  );
  polygon(
    ctx,
    [
      [-12, -115],
      [-18, -151],
      [-8, -142],
      [-2, -163],
      [5, -142],
      [15, -145],
      [10, -127],
      [28, -122],
      [25, -115],
    ],
    '#323a36',
    '#a08b60',
  );
  ctx.strokeStyle = '#baa16b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-20, -88);
  ctx.lineTo(18, -63);
  ctx.moveTo(20, -89);
  ctx.lineTo(-15, -62);
  ctx.stroke();
  ctx.fillStyle = '#ddc38b';
  ctx.fillRect(6, -139, 3, 2);
  ctx.strokeStyle = '#a18957';
  ctx.lineWidth = 2;
  ctx.strokeRect(-8, -46, 16, 24);
  ctx.restore();
}
export const egyptAssets = { sandstone, glyph, pyramid, torch, statue };
