import { LAND, QUICKSAND } from '../stage02Layout.js';
import { MATERIAL_WORLD } from '../../../shared/crafting/materialLayout.js';

export const PLANK_WORLD = {
  materialScale: MATERIAL_WORLD.scale,
  materialGroundY: MATERIAL_WORLD.groundY,
  thickness: 10,
  overlap: 24,
  placement: { turn: 0.3, duration: 0.95, arc: 0.18 },
  warning: { start: 0.85, rampTime: 0.65, intensity: 0.65, frequency: 11, sag: 0.35 },
  fall: { wait: 0.9, duration: 0.85, angle: 0.6, drop: 25, slide: 16 },
  sink: { speed: 58, duration: 2.2, tilt: 0.08, ripples: true },
};

// Both visible ends rest on existing masonry. There is no extra bearing/platform.
export function crossingGeometry() {
  const x = QUICKSAND.x - PLANK_WORLD.overlap;
  const w = QUICKSAND.w + PLANK_WORLD.overlap * 2;
  const leftY = LAND.low.y - PLANK_WORLD.thickness;
  const rightY = LAND.lower.y - PLANK_WORLD.thickness;
  const angle = Math.atan2(rightY - leftY, w);
  const length = Math.hypot(w, rightY - leftY);
  const pose = {
    x: x + w / 2 - (Math.sin(angle) * PLANK_WORLD.thickness) / 2,
    y: (leftY + rightY) / 2 + (Math.cos(angle) * PLANK_WORLD.thickness) / 2,
    angle,
  };
  return { x, w, leftY, rightY, angle, length, pose };
}
