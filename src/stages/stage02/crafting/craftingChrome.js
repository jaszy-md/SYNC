import { getCharacterImage } from '../../../entities/player/characterAssets.js';
import { CRAFT_ASSETS } from './assetConfig.js';
import { CRAFT_UI as UI } from './visualConfig.js';
import { drawCraftAsset } from './craftingAssets.js';

export function bevelRect(ctx, x, y, w, h, bevel = 4) {
  ctx.beginPath();
  ctx.moveTo(x + bevel, y);
  ctx.lineTo(x + w - bevel, y);
  ctx.lineTo(x + w, y + bevel);
  ctx.lineTo(x + w, y + h - bevel);
  ctx.lineTo(x + w - bevel, y + h);
  ctx.lineTo(x + bevel, y + h);
  ctx.lineTo(x, y + h - bevel);
  ctx.lineTo(x, y + bevel);
  ctx.closePath();
}
const clamp = (t) => Math.max(0, Math.min(1, t));
export function progressionState(craft, reducedMotion = false) {
  const complete = ['complete', 'delivered'].includes(craft.state);
  const active = complete ? 4 : Math.max(0, craft.stepIndex);
  const t = UI.tracker;
  const age = reducedMotion ? Infinity : craft.age;
  return {
    active,
    check: active > 0 ? clamp(age / t.checkTime) : 1,
    connection: active > 0 ? clamp((age - t.checkTime) / t.lineTime) : 1,
    activation: active > 0 ? clamp((age - t.checkTime - t.lineTime) / t.activateTime) : 1,
  };
}
export function trackerNodes() {
  const t = UI.tracker;
  return t.icons.map((icon, index) => ({
    x: t.x + index * t.spacing,
    y: t.y,
    w: t.w,
    h: t.h,
    icon,
  }));
}
function line(ctx, x, end, y, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(end, y);
  ctx.stroke();
}
export function drawProgression(ctx, craft, reducedMotion) {
  const t = UI.tracker,
    state = progressionState(craft, reducedMotion),
    nodes = trackerNodes();
  line(ctx, 64, nodes[0].x - t.w / 2, t.y, t.gold, t.lineWidth);
  for (let i = 0; i < 3; i++) {
    const start = nodes[i].x + t.w / 2,
      end = nodes[i + 1].x - t.w / 2;
    line(ctx, start, end, t.y, t.neutral, t.lineWidth);
    const fill = i < state.active - 1 ? 1 : i === state.active - 1 ? state.connection : 0;
    if (fill) line(ctx, start, start + (end - start) * fill, t.y, t.gold, t.lineWidth);
  }
  line(ctx, nodes[3].x + t.w / 2, 896, t.y, state.active === 4 ? t.gold : t.neutral, t.lineWidth);
  for (const [index, node] of nodes.entries()) {
    const done = index < state.active,
      active = index === state.active;
    const x = node.x - node.w / 2,
      y = node.y - node.h / 2;
    ctx.save();
    ctx.fillStyle = t.background;
    ctx.strokeStyle = done ? t.green : active && state.activation > 0 ? t.gold : t.neutral;
    ctx.lineWidth = active ? 1.8 : 1;
    if (active) {
      ctx.shadowBlur = t.glow * state.activation;
      ctx.shadowColor = t.gold;
    }
    bevelRect(ctx, x, y, node.w, node.h, 4);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha *= done
      ? 1
      : active
        ? t.futureAlpha + (1 - t.futureAlpha) * state.activation
        : t.futureAlpha;
    drawCraftAsset(
      ctx,
      node.icon.kind,
      node.x,
      node.y,
      node.icon.w ?? t.iconW,
      node.icon.h ?? t.iconH,
      node.icon.angle ?? 0,
    );
    ctx.restore();
    if (done) {
      const progress = index === state.active - 1 ? state.check : 1;
      ctx.save();
      ctx.globalAlpha *= progress;
      ctx.translate(x + node.w - 8, y + 8);
      ctx.scale(0.7 + progress * 0.3, 0.7 + progress * 0.3);
      ctx.strokeStyle = '#bcdf9c';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(-1, 3);
      ctx.lineTo(4, -3);
      ctx.stroke();
      ctx.restore();
    }
  }
}
export function drawDecorativeFrame(ctx) {
  const f = UI.frame,
    image = getCharacterImage(CRAFT_ASSETS.frame);
  ctx.save();
  if (image) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    // Keep the entire transparent source canvas: foliage and titleboard are not trimmed.
    ctx.drawImage(image, f.x, f.y, f.w, f.h);
  } else {
    for (const [x, y, w, h, angle] of [
      [480, 2, 984, 22, 0],
      [480, 482, 984, 22, 0],
      [-2, 242, 490, 22, Math.PI / 2],
      [962, 242, 490, 22, Math.PI / 2],
      [480, UI.title.y, 250, 62, 0],
    ])
      drawCraftAsset(ctx, 'plankA', x, y, w, h, angle);
  }
  ctx.restore();
}
export function drawFrameTitle(ctx) {
  const title = UI.title;
  ctx.save();
  ctx.font = `${title.fontWeight} ${title.fontSize}px ${title.fontFamily}`;
  ctx.letterSpacing = title.letterSpacing;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = title.shadow.color;
  ctx.shadowBlur = title.shadow.blur;
  ctx.shadowOffsetY = title.shadow.offsetY;
  ctx.fillStyle = title.color;
  ctx.fillText('Oversteekplanken', title.x, title.y, title.maxWidth);
  ctx.restore();
}
export function drawCloseButton(ctx, craft) {
  const r = UI.close;
  const hover =
    craft.cursor.x >= r.x &&
    craft.cursor.x <= r.x + r.w &&
    craft.cursor.y >= r.y &&
    craft.cursor.y <= r.y + r.h;
  const pressed = craft.closePressedAt != null && craft.age - craft.closePressedAt < r.pressedTime;
  ctx.save();
  ctx.shadowColor = '#140e09';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 2;
  bevelRect(ctx, r.x, r.y, r.w, r.h, r.bevel);
  ctx.fillStyle = pressed ? '#68401f' : hover ? '#bc854b' : '#94602f';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = hover ? '#edd596' : '#402b1b';
  ctx.lineWidth = hover ? 2 : 1.5;
  ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.globalAlpha *= 0.18;
  ctx.strokeStyle = '#e5b772';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) line(ctx, r.x + 3, r.x + r.w - 3, r.y + 8 + i * 10, '#e5b772', 1);
  ctx.restore();
  const cx = r.x + r.w / 2,
    cy = r.y + r.h / 2 + (pressed ? 1 : 0);
  ctx.strokeStyle = '#ffedc4';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy - 5);
  ctx.lineTo(cx + 5, cy + 5);
  ctx.moveTo(cx + 5, cy - 5);
  ctx.lineTo(cx - 5, cy + 5);
  ctx.stroke();
  ctx.restore();
}
