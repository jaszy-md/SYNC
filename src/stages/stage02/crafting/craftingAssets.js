import { ASSET_GEOMETRY, TOOL_VISUALS } from './assetConfig.js';
import { assetLayout, assetAnchor } from './assetGeometry.js';
import { withObjectTransform } from './objectTransform.js';
export { CRAFT_ASSETS } from './assetConfig.js';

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
  // Long, uneven fibres bend around a knot instead of repeating short dashes.
  ctx.strokeStyle = dark ? '#593b28' : '#82552f';
  ctx.lineWidth = Math.max(1, h / 44);
  for (let row = 1; row < 4; row++) {
    ctx.beginPath();
    for (let col = 7; col < w - 6; col += 7) {
      const x = -w / 2 + col;
      const y =
        -h / 2 + (h * row) / 4 + Math.sin(col * 0.045 + row * 2.7) * Math.max(0.5, h * 0.04);
      if (col === 7) ctx.moveTo(x, Math.round(y));
      else ctx.lineTo(x, Math.round(y));
    }
    ctx.stroke();
  }
  if (h > 14 && w > 80) {
    ctx.strokeStyle = '#70492d';
    ctx.lineWidth = 2;
    ctx.strokeRect(-w * 0.23, -3, 10, 5);
    ctx.fillStyle = '#5c3a25';
    ctx.fillRect(-w * 0.23 + 3, -1, 4, 2);
  }
}

export function drawCraftAsset(ctx, kind, x, y, w, h, angle = 0, options = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const layout = assetLayout(kind, w, h);
  const image = layout.image;
  if (!image) {
    w = layout.w;
    h = layout.h;
  }
  if (image) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      image,
      layout.source.x,
      layout.source.y,
      layout.source.w,
      layout.source.h,
      layout.x,
      layout.y,
      layout.w,
      layout.h,
    );
  } else if (kind === 'nail') {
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
    ctx.fillRect(-w / 2, -h / 2 + 2, 9, h * 0.21);
    ctx.fillStyle = '#506b72';
    ctx.beginPath();
    ctx.moveTo(w * 0.22, -h / 2 + 3);
    ctx.lineTo(w / 2, -h / 2 + 14);
    ctx.lineTo(w / 2 - 5, -h / 2 + 23);
    ctx.lineTo(w * 0.2, -h / 2 + 18);
    ctx.fill();
  } else if (kind === 'crossing') {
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
  } else if (kind === 'rack') {
    ctx.fillStyle = '#342a20';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    for (let col = 0; col < 5; col++) {
      ctx.save();
      ctx.translate(-w / 2 + 23 + col * 44, 0);
      ctx.rotate(Math.PI / 2);
      wood(ctx, h - 8, 41, true);
      ctx.restore();
    }
    ctx.fillStyle = '#b7aaa0';
    ctx.fillRect(-5, -h / 2 + 37, 10, 4);
    ctx.fillStyle = '#1c211b';
    ctx.fillRect(-3, -h / 2 + 41, 5, 6);
    // A metal-lined nail tray and a low shelf keep empty storage positions visible.
    ctx.fillStyle = '#252b28';
    ctx.fillRect(-87, 43, 174, 14);
    ctx.fillStyle = '#a1a58d';
    ctx.fillRect(-87, 43, 174, 3);
    ctx.fillStyle = '#a77b48';
    ctx.fillRect(-94, 146, 188, 6);
    ctx.fillStyle = '#443020';
    ctx.fillRect(-88, 152, 8, 2);
    ctx.fillRect(80, 152, 8, 2);
  } else if (kind === 'bench') {
    ctx.fillStyle = '#201d17';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    for (let row = 0; row < 8; row++) {
      ctx.save();
      ctx.translate(0, -h / 2 + 10 + (row * (h - 20)) / 8 + (h - 20) / 16);
      wood(ctx, w - 16, (h - 20) / 8 - 2, true);
      ctx.restore();
    }
    if (options.border !== false) {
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
    }
  } else {
    wood(ctx, layout.w, layout.h, kind === 'connector');
    if (kind === 'connector')
      for (const hole of ASSET_GEOMETRY.connector.anchors.holes) {
        const p = assetAnchor('connector', hole, w, h);
        ctx.fillStyle = '#171a13';
        ctx.beginPath();
        ctx.arc(p.x, p.y, h * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
  }
  ctx.restore();
}

export function drawHammer(ctx, pose) {
  const grip = assetAnchor('hammer', ASSET_GEOMETRY.hammer.anchors.grip, pose.w, pose.h);
  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.angle);
  drawCraftAsset(ctx, 'hammer', -grip.x, -grip.y, pose.w, pose.h);
  ctx.restore();
}
export function drawAssetHighlight(ctx, kind, pose, color = '#e8c66c', strength = 0.75) {
  withObjectTransform(ctx, pose, () => {
    ctx.globalAlpha *= strength;
    ctx.shadowColor = color;
    ctx.shadowBlur = TOOL_VISUALS.glow.blur;
    ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
    drawCraftAsset(ctx, kind, 0, 0, pose.w, pose.h);
    ctx.shadowBlur = TOOL_VISUALS.glow.blur * 0.4;
    drawCraftAsset(ctx, kind, 0, 0, pose.w, pose.h);
  });
}
