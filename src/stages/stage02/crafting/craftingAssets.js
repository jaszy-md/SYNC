import { getCharacterImage } from '../../../entities/player/characterAssets.js';

// PNGs use these fixed logical bounds; gameplay never reads image dimensions.
export const CRAFT_ASSETS = {
  plankA: '/assets/images/stage2/crafting/plank-a.png',
  plankB: '/assets/images/stage2/crafting/plank-b.png',
  connector: '/assets/images/stage2/crafting/connector.png',
  nail: '/assets/images/stage2/crafting/nail.png',
  hammer: '/assets/images/stage2/crafting/hammer.png',
  bench: '/assets/images/stage2/crafting/workbench.png',
  bridge: '/assets/images/stage2/crafting/bridge.png',
};

function wood(ctx, w, h, dark = false) {
  ctx.fillStyle = '#352319';
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2 + 3);
  ctx.lineTo(-w / 2 + 5, -h / 2);
  ctx.lineTo(w / 2 - 3, -h / 2);
  ctx.lineTo(w / 2, -h / 2 + 4);
  ctx.lineTo(w / 2, h / 2 - 3);
  ctx.lineTo(w / 2 - 6, h / 2);
  ctx.lineTo(-w / 2, h / 2 - 1);
  ctx.lineTo(-w / 2, -h / 2 + 3);
  ctx.fill();
  ctx.fillStyle = dark ? '#785032' : '#ae7944';
  ctx.fillRect(-w / 2 + 2, -h / 2 + 3, w - 4, h - 6);
  ctx.fillStyle = dark ? '#ab7b4c' : '#dfb773';
  ctx.fillRect(-w / 2 + 5, -h / 2 + 2, w - 10, Math.max(1, h * 0.08));
  ctx.fillStyle = '#65402a';
  for (let row = 1; row < 4; row++) {
    for (let col = 11 + row * 9; col < w - 10; col += 39)
      ctx.fillRect(
        -w / 2 + col,
        -h / 2 + (h * row) / 4,
        Math.min(24, w - col - 4),
        Math.max(1, h / 32),
      );
  }
  if (h > 14 && w > 80) {
    ctx.strokeStyle = '#70492d';
    ctx.lineWidth = 2;
    ctx.strokeRect(-w * 0.23, -3, 10, 5);
    ctx.fillStyle = '#5c3a25';
    ctx.fillRect(-w * 0.23 + 3, -1, 4, 2);
  }
}

export function drawCraftAsset(ctx, kind, x, y, w, h, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const image = getCharacterImage(CRAFT_ASSETS[kind]);
  if (image) ctx.drawImage(image, -w / 2, -h / 2, w, h);
  else if (kind === 'nail') {
    ctx.fillStyle = '#26363b';
    ctx.fillRect(-3, -h / 2, 6, h - 3);
    ctx.fillStyle = '#b1c1c4';
    ctx.fillRect(-1, -h / 2 + 3, 3, h - 7);
    ctx.fillStyle = '#6e8289';
    ctx.fillRect(-w / 2, -h / 2, w, 5);
    ctx.fillStyle = '#eef5ec';
    ctx.fillRect(-w / 2 + 2, -h / 2, w - 4, 2);
  } else if (kind === 'hammer') {
    // Image bounds 84x106; the head centre is 0,-39 in these bounds.
    ctx.fillStyle = '#3e291c';
    ctx.fillRect(-6, -h * 0.29, 15, h * 0.76);
    ctx.fillStyle = '#bd874e';
    ctx.fillRect(-4, -h * 0.29, 9, h * 0.74);
    ctx.fillStyle = '#67452c';
    for (let row = 6; row < h * 0.4; row += 7) ctx.fillRect(-5, row, 12, 3);
    ctx.fillStyle = '#25343a';
    ctx.fillRect(-w / 2, -h / 2, w * 0.75, h * 0.24);
    ctx.fillStyle = '#81999e';
    ctx.fillRect(-w / 2 + 3, -h / 2 + 3, w * 0.69, h * 0.17);
    ctx.fillStyle = '#d1dfd9';
    ctx.fillRect(-w / 2 + 3, -h / 2 + 3, w * 0.68, 3);
    ctx.fillStyle = '#9eafb0';
    ctx.fillRect(-w / 2 - 2, -h / 2 + 2, 9, h * 0.21);
    ctx.fillStyle = '#506b72';
    ctx.beginPath();
    ctx.moveTo(w * 0.22, -h / 2 + 3);
    ctx.lineTo(w / 2, -h / 2 + 14);
    ctx.lineTo(w / 2 - 5, -h / 2 + 23);
    ctx.lineTo(w * 0.2, -h / 2 + 18);
    ctx.fill();
  } else if (kind === 'bridge') {
    const gap = Math.max(1, w / 220);
    ctx.save();
    ctx.translate(-w / 4, 0);
    wood(ctx, w / 2 - gap, h);
    ctx.restore();
    ctx.save();
    ctx.translate(w / 4, 0);
    wood(ctx, w / 2 - gap, h);
    ctx.restore();
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(0, side * h * 0.24);
      wood(ctx, w * 0.22, Math.max(3, h * 0.28), true);
      ctx.restore();
      ctx.fillStyle = '#d5dfd4';
      for (const end of [-1, 1])
        ctx.fillRect(end * w * 0.075 - 1, side * h * 0.24 - 1, Math.max(2, w / 110), 2);
    }
  } else if (kind === 'bench') {
    ctx.fillStyle = '#201d17';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    for (let row = 0; row < 8; row++) {
      ctx.save();
      ctx.translate(0, -h / 2 + 10 + (row * (h - 20)) / 8 + (h - 20) / 16);
      wood(ctx, w - 16, (h - 20) / 8 - 2, true);
      ctx.restore();
    }
    ctx.strokeStyle = '#bd9256';
    ctx.lineWidth = 4;
    ctx.strokeRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10);
    for (const side of [-1, 1])
      for (const row of [-1, 1]) {
        ctx.fillStyle = '#302e28';
        ctx.fillRect(side * (w / 2 - 17) - 4, row * (h / 2 - 17) - 4, 8, 8);
        ctx.fillStyle = '#a1aaa0';
        ctx.fillRect(side * (w / 2 - 17) - 2, row * (h / 2 - 17) - 3, 4, 2);
      }
  } else wood(ctx, w, h, kind === 'connector');
  ctx.restore();
}

export function drawHammer(ctx, hammer) {
  // Keep the visual head exactly on the collision point while rotating the handle.
  ctx.save();
  ctx.translate(hammer.x, hammer.y);
  ctx.rotate(hammer.angle);
  drawCraftAsset(ctx, 'hammer', 0, 39, 84, 106);
  ctx.restore();
}
