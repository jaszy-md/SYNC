import { PYRAMID_STONE as STONE, PYRAMID_DIM } from '../stages/stage03/pyramidPalette.js';
import { sandstone } from '../stages/stage03/egyptAssets.js';
import { CROWN, WORLD, PYRAMID, INTERIOR } from '../stages/stage03/foundationLayout.js';
import { drawPyramidSky, drawPyramidSand } from '../stages/stage03/pyramidSky.js';
// A single triangular silhouette outside the playfield, with no separate roof.
export function surroundGeometry(rect, viewportHeight, cameraY) {
  const scale = rect.width / 1200;
  const tip = { x: rect.left + rect.width / 2, y: rect.top + (330 + CROWN.tip - cameraY) * scale };
  const floorY = rect.top + (330 + WORLD.ground - cameraY) * scale;
  const floorHeight = Math.max(
    0,
    Math.min((WORLD.height - WORLD.ground) * scale, rect.top + rect.height - floorY),
  );
  const groundY = floorY + floorHeight;
  const baseY = Math.min(groundY, Math.max(viewportHeight + 180, rect.top + rect.height + 180));
  const half = (baseY - tip.y) * CROWN.slope;
  return {
    tip,
    groundY,
    floorY,
    floorHeight,
    left: { x: tip.x - half, y: baseY },
    right: { x: tip.x + half, y: baseY },
  };
}
function drawSurround(ctx, width, height, rect, cameraY, assets) {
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
  ctx.fillStyle = PYRAMID_DIM;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
  ctx.strokeStyle = '#dcc28b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.left.x, p.left.y);
  ctx.lineTo(p.tip.x, p.tip.y);
  ctx.lineTo(p.right.x, p.right.y);
  ctx.stroke();
  ctx.strokeStyle = PYRAMID_DIM;
  ctx.stroke();
  drawPyramidSand(ctx, { x: 0, y: 0, w: width, h: height }, p.groundY, scale);
  if (p.floorHeight > 0) {
    // Extend the same sandstone rows past both sides of the game canvas.
    // Align the tile origin to the in-game floor instead of restarting at the frame.
    const originX = rect.left + (600 - INTERIOR.center) * scale;
    const worldLeft = -originX / scale;
    const start = PYRAMID.left + Math.floor((worldLeft - PYRAMID.left) / 70) * 70;
    ctx.save();
    ctx.translate(originX, p.floorY);
    ctx.scale(scale, scale);
    (assets?.sandstone ?? sandstone)(
      ctx,
      start,
      0,
      width / scale + 140,
      p.floorHeight / scale,
      true,
    );
    ctx.fillStyle = PYRAMID_DIM;
    ctx.fillRect(start, 0, width / scale + 140, p.floorHeight / scale);
    ctx.restore();
  }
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
    drawSurround(ctx, innerWidth, innerHeight, rect, frame.camera.y, frame.assets);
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
