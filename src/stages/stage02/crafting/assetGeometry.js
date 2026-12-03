import { getCharacterImage, preloadImage } from '../../../entities/player/characterAssets.js';
import { ASSET_GEOMETRY, CRAFT_ASSETS, TOOL_VISUALS } from './assetConfig.js';
import { localPoint } from './objectTransform.js';

const masks = new WeakMap();
export const assetKind = (part) =>
  part.kind === 'plank' ? (part.id === 'plank-b' ? 'plankB' : 'plankA') : part.kind;
export function preloadCraftAssets() {
  return Promise.all(
    ['hammer', 'nail', 'connector', 'frame'].map((kind) => preloadImage(CRAFT_ASSETS[kind])),
  );
}
function imageMask(image) {
  if (masks.has(image)) return masks.get(image);
  let mask = null;
  if (typeof document !== 'undefined')
    try {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let left = canvas.width,
        right = 0,
        top = canvas.height,
        bottom = 0;
      for (let y = 0; y < canvas.height; y++)
        for (let x = 0; x < canvas.width; x++)
          if (pixels[(y * canvas.width + x) * 4 + 3] > 16) {
            left = Math.min(left, x);
            right = Math.max(right, x + 1);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y + 1);
          }
      mask = {
        width: canvas.width,
        height: canvas.height,
        trim: { x: left, y: top, w: right - left, h: bottom - top },
        alpha: (x, y) => pixels[(Math.floor(y) * canvas.width + Math.floor(x)) * 4 + 3] ?? 0,
      };
    } catch {
      /* Geometry metadata remains available without Canvas pixel access. */
    }
  masks.set(image, mask);
  return mask;
}
export function assetLayout(kind, w, h, supplied) {
  const image = getCharacterImage(CRAFT_ASSETS[kind]);
  const info = supplied ??
    (image && imageMask(image)) ??
    ASSET_GEOMETRY[kind] ?? { width: image?.naturalWidth ?? w, height: image?.naturalHeight ?? h };
  const source = info.trim ?? { x: 0, y: 0, w: info.width, h: info.height };
  const scale = Math.min(w / source.w, h / source.h);
  return {
    image,
    info,
    source,
    scale,
    x: (-source.w * scale) / 2,
    y: (-source.h * scale) / 2,
    w: source.w * scale,
    h: source.h * scale,
  };
}
export function assetAnchor(kind, anchor, w, h) {
  const layout = assetLayout(kind, w, h);
  return {
    x: layout.x + (anchor.x * layout.info.width - layout.source.x) * layout.scale,
    y: layout.y + (anchor.y * layout.info.height - layout.source.y) * layout.scale,
  };
}
export function worldAnchor(pose, anchor) {
  const c = Math.cos(pose.angle ?? 0),
    s = Math.sin(pose.angle ?? 0),
    scale = pose.scale ?? 1;
  return {
    x: pose.x + (anchor.x * c - anchor.y * s) * scale,
    y: pose.y + (anchor.x * s + anchor.y * c) * scale,
  };
}
export function connectorHole(pose, index) {
  return worldAnchor(
    pose,
    assetAnchor('connector', ASSET_GEOMETRY.connector.anchors.holes[index], pose.w, pose.h),
  );
}
export function nailVisual(nail) {
  const { w, h, seatedHead } = TOOL_VISUALS.nail;
  const tip = assetAnchor('nail', ASSET_GEOMETRY.nail.anchors.tip, w, h);
  const head = assetAnchor('nail', ASSET_GEOMETRY.nail.anchors.head, w, h);
  const depth = ((tip.y - head.y - seatedHead) * (nail.visualHits ?? nail.hits)) / 3;
  return {
    x: nail.target.x - tip.x,
    y: nail.target.y - tip.y + depth,
    w,
    h,
    angle: 0,
    clipY: nail.target.y + 3,
  };
}
export function nailHeadPoint(nail) {
  const pose = nailVisual(nail);
  return worldAnchor(pose, assetAnchor('nail', ASSET_GEOMETRY.nail.anchors.head, pose.w, pose.h));
}
export function assetHitLocal(kind, point, w, h, supplied) {
  const layout = assetLayout(kind, w, h, supplied);
  if (
    point.x < layout.x ||
    point.y < layout.y ||
    point.x > layout.x + layout.w ||
    point.y > layout.y + layout.h
  )
    return false;
  const x = layout.source.x + (point.x - layout.x) / layout.scale;
  const y = layout.source.y + (point.y - layout.y) / layout.scale;
  if (layout.info.alpha) return layout.info.alpha(x, y) > 16;
  // Sensible silhouettes when a PNG is unavailable (or tests run without a DOM).
  const nx = (x - layout.source.x) / layout.source.w,
    ny = (y - layout.source.y) / layout.source.h;
  if (kind === 'hammer') return ny < 0.26 || (nx > 0.34 && nx < 0.66);
  if (kind === 'nail') return ny < 0.15 || (nx > 0.32 && nx < 0.68);
  return true;
}
export function hitAsset(point, pose, kind = assetKind(pose)) {
  return assetHitLocal(kind, localPoint(point, pose), pose.w, pose.h);
}
