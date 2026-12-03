import { connectorHole, nailHeadPoint } from './assetGeometry.js';
import { CRAFT_UI } from './visualConfig.js';
import { PLANK_WORLD } from '../objects/plankConfig.js';
export const CRAFT_STATES = Object.freeze({
  AVAILABLE: 'available',
  INTRO: 'intro',
  PLANKS: 'planks',
  CONNECTORS: 'connectors',
  NAILS: 'nails',
  HAMMER: 'hammer',
  COMPLETE: 'complete',
  DELIVERED: 'delivered',
});
export const CRAFT_STEPS = ['planks', 'connectors', 'nails', 'hammer'].map((state) => ({ state }));
export const BENCH = { width: 960, height: 500 };
export const CLOSE = CRAFT_UI.close;
export const MATERIALS = { x: 655, y: 485, w: 36, h: 46 };
export const MATERIAL_POSES = [
  { x: 652, y: 474, angle: -1.3, w: 118, h: 12 },
  { x: 669, y: 477, angle: -1.39, w: 110, h: 12 },
].map((pose) => {
  const scale = PLANK_WORLD.materialScale;
  const w = pose.w * scale,
    h = pose.h * scale;
  return {
    ...pose,
    w,
    h,
    y:
      PLANK_WORLD.materialGroundY -
      (Math.abs(Math.sin(pose.angle)) * w + Math.abs(Math.cos(pose.angle)) * h) / 2,
  };
});
export const HAMMER_HOME = { x: 824, y: 190 };
export const HAMMER_STORAGE = { kind: 'hammer', x: 824, y: 229, w: 84, h: 106, angle: -0.12 };
export const RACK = { x: 710, y: 140, w: 222, h: 308 };
export const HITS_REQUIRED = 3;
export const SNAP_DISTANCE = 38;
export function createCraftParts() {
  const parts = [
    {
      id: 'plank-a',
      kind: 'plank',
      phase: 'planks',
      x: 220,
      y: 200,
      angle: -0.1,
      w: 245,
      h: 48,
      target: { x: 250, y: 280 },
    },
    {
      id: 'plank-b',
      kind: 'plank',
      phase: 'planks',
      x: 460,
      y: 365,
      angle: 0.12,
      w: 245,
      h: 48,
      target: { x: 495, y: 280 },
    },
    ...[268, 292].map((y, i) => ({
      id: `connector-${i}`,
      kind: 'connector',
      phase: 'connectors',
      x: 824,
      y: 397 + i * 27,
      angle: 0,
      w: 75,
      h: 24,
      target: { x: i === 0 ? 360 : 385, y },
    })),
  ].map((part) => ({
    ...part,
    home: { x: part.x, y: part.y, angle: part.angle },
    placed: false,
    feedback: 0,
  }));
  const connectors = parts.filter((part) => part.kind === 'connector');
  connectors.forEach((connector) => {
    for (let hole = 0; hole < 2; hole++) {
      const target = connectorHole({ ...connector, ...connector.target }, hole);
      const index = parts.filter((part) => part.kind === 'nail').length;
      const home = { x: 772 + index * 34, y: 324, angle: 0 };
      parts.push({
        id: 'nail-' + index,
        kind: 'nail',
        phase: 'nails',
        ...home,
        w: 12,
        h: 32,
        home,
        target,
        connectorId: connector.id,
        holeIndex: hole,
        hits: 0,
        placed: false,
        feedback: 0,
      });
    }
  });
  return parts;
}
export function benchFrame(world) {
  const outer = CRAFT_UI.frame;
  const scale = Math.min(
    (world.width * CRAFT_UI.viewportFill) / outer.w,
    (world.height * CRAFT_UI.viewportFill) / outer.h,
  );
  return {
    x: (world.width - outer.w * scale) / 2 - outer.x * scale,
    y: (world.height - outer.h * scale) / 2 - outer.y * scale,
    scale,
  };
}
export function nailHead(nail) {
  return nailHeadPoint(nail).y;
}
export function contains(point, rect) {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.w &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.h
  );
}
