import { PYRAMID_STONE as STONE } from '../stages/stage03/pyramidPalette.js';
import { CROWN } from '../stages/stage03/foundationLayout.js';
import { drawPyramidSky } from '../stages/stage03/pyramidSky.js';
// A single triangular silhouette outside the playfield, with no separate roof.
export function surroundGeometry(rect, viewportHeight, cameraY) {
  const scale = rect.width / 1200;
  const tip = { x: rect.left + rect.width / 2, y: rect.top + (330 + CROWN.tip - cameraY) * scale };
  const baseY = Math.max(viewportHeight + 180, rect.top + rect.height + 180);
  const half = (baseY - tip.y) * CROWN.slope;
  return {
    tip,
    left: { x: tip.x - half, y: baseY },
    right: { x: tip.x + half, y: baseY },
  };
}
function drawSurround(ctx, width, height, rect, cameraY) {
  const p = surroundGeometry(rect, height, cameraY);
  drawPyramidSky(ctx, { x: 0, y: 0, w: width, h: height });
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(p.tip.x, p.tip.y);
  ctx.lineTo(p.right.x, p.right.y);
  ctx.lineTo(p.left.x, p.left.y);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = STONE.face;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = STONE.shadow;
  ctx.beginPath();
  ctx.moveTo(p.tip.x, p.tip.y);
  ctx.lineTo(p.tip.x + (p.right.x - p.tip.x) * 0.22, p.right.y);
  ctx.lineTo(p.right.x, p.right.y);
  ctx.closePath();
  ctx.fill();
  const scale = rect.width / 1200,
    row = 48 * scale,
    col = 96 * scale,
    origin = rect.top + (330 - cameraY) * scale;
  const first = Math.floor(-origin / row) - 1;
  ctx.strokeStyle = STONE.joints;
  ctx.lineWidth = 1;
  for (let i = first; origin + i * row < height + row; i++) {
    const y = origin + i * row;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
    for (let x = ((rect.left - 720 * scale) % col) - col; x < width + col; x += col) {
      const offset = ((i % 2) * col) / 2;
      ctx.beginPath();
      ctx.moveTo(x + offset, y);
      ctx.lineTo(x + offset, y + row);
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.strokeStyle = '#dcc28b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.left.x, p.left.y);
  ctx.lineTo(p.tip.x, p.tip.y);
  ctx.lineTo(p.right.x, p.right.y);
  ctx.stroke();
}
// Bound only to Stage 03. Painting happens on the same frame and interpolated camera
// as the game canvas, rather than in a second animation loop.
export function createEgyptSurround(app) {
  const doc = globalThis.document;
  if (!doc?.createElement || !app?.append) return { bindStage() {}, dispose() {} };
  let canvas,
    ctx,
    stage,
    rect,
    dirty = true,
    observer;
  const resize = () => {
    dirty = true;
  };
  const paint = (frame) => {
    if (frame.scene !== 'interior') {
      if (canvas) canvas.hidden = true;
      return;
    }
    if (!canvas) {
      canvas = doc.createElement('canvas');
      canvas.id = 'egypt-pyramid-surround';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.className = 'egypt-pyramid-surround';
      app.append(canvas);
      ctx = canvas.getContext('2d');
      const game = app.querySelector('#canvas-wrap canvas');
      if (!ctx || !game) return;
      observer = new ResizeObserver(resize);
      observer.observe(game);
      globalThis.addEventListener('resize', resize);
    }
    if (!ctx) return;
    if (dirty) {
      rect = app.querySelector('#canvas-wrap canvas').getBoundingClientRect();
      const dpr = globalThis.devicePixelRatio || 1;
      canvas.width = Math.ceil(innerWidth * dpr);
      canvas.height = Math.ceil(innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dirty = false;
    }
    if (!rect.width || !rect.height) return;
    frame.viewport = { top: rect.top, height: innerHeight, scale: rect.width / 1200 };
    canvas.hidden = false;
    canvas.style.opacity = String(frame.doorTransition?.surroundOpacity ?? 1);
    canvas.dataset.cameraY = String(frame.camera.y);
    drawSurround(ctx, innerWidth, innerHeight, rect, frame.camera.y);
  };
  return {
    bindStage(next) {
      if (stage === next) {
        dirty = true;
        return;
      }
      if (stage?.presentFrame === paint) stage.presentFrame = null;
      stage = next?.id === 3 ? next : null;
      if (stage) stage.presentFrame = paint;
      else if (canvas) canvas.hidden = true;
      dirty = true;
    },
    dispose() {
      if (stage?.presentFrame === paint) stage.presentFrame = null;
      observer?.disconnect();
      globalThis.removeEventListener('resize', resize);
      canvas?.remove();
      stage = null;
    },
  };
}
