// Active interior test layout. Exterior artwork keeps its own pyramid proportions.
export const WORLD = { width: 3300, height: 2760, ground: 2600, top: -700 };
export const PYRAMID = { left: 580, right: 3100, center: 1840, tip: 1150, ground: 2600, wall: 22 };
export const INTERIOR = { left: 720, right: 1920, center: 1320, floorHeight: 660, floors: 5 };
export const rect = (x, y, w, h = 16) => ({ x, y, w, h });
export const LEVELS = Array.from(
  { length: INTERIOR.floors },
  (_, i) => WORLD.ground - i * INTERIOR.floorHeight,
);
// Broad lower floors; a gentle, continuous bend only near the upper floor.
const taperStart = LEVELS[3],
  taperSpan = taperStart - WORLD.top;
export const CROWN = { tip: WORLD.top - (518 * taperSpan) / 140 };
export const interiorHalfWidth = (y) => {
  const t = Math.max(0, (taperStart - y) / taperSpan);
  return Math.max(0, t <= 1 ? 588 - 70 * t * t : 518 - 140 * (t - 1));
};
export const leftWall = (y) => INTERIOR.center - interiorHalfWidth(y);
export const rightWall = (y) => INTERIOR.center + interiorHalfWidth(y);
export const exteriorLeftWall = (y) =>
  PYRAMID.center -
  ((y - PYRAMID.tip) / (PYRAMID.ground - PYRAMID.tip)) * (PYRAMID.center - PYRAMID.left);
export const ENTRANCE = {
  lever: rect(640, 2540, 38, 60),
  wheel: rect(540, 2540, 50, 60),
  gate: rect(760, 2470, 72, 130),
  roof: rect(675, 2450, 200, 22),
  insideX: 860,
};
export const GROUND = rect(0, WORLD.ground, WORLD.width, WORLD.height - WORLD.ground);
// Solid rectangular beams: top, underside and side collisions use shared physics.
// Ten attainable 66-pixel jumps span one full 660-pixel-high floor.
export const PLATFORMS = Array.from({ length: (INTERIOR.floors - 1) * 10 }, (_, i) => {
  const step = i + 1,
    cycle = step % 8,
    col = cycle <= 4 ? cycle : 8 - cycle,
    y = WORLD.ground - step * 66;
  const width = 140;
  const x = Math.max(
    leftWall(y - 56) + 16,
    Math.min(INTERIOR.center - 410 + col * 170, rightWall(y - 56) - width - 16),
  );
  return {
    ...rect(x, y, width, 10),
    id: 'beam-' + step,
    step,
    floor: step % 10 === 0 ? step / 10 : null,
  };
});
export const FLOORS = [GROUND, ...PLATFORMS.filter((p) => p.floor !== null)];
export const TOUR = PLATFORMS;
export const RESERVED_AREAS = Object.freeze([
  { id: 'anubis', floor: 1 },
  { id: 'task-two', floor: 2 },
  { id: 'traps', floor: 3 },
  { id: 'hidden-chamber', floor: 0 },
  { id: 'exits', floor: 4 },
]);
export function foundationSolids(entrance, scene = 'exterior') {
  return [
    GROUND,
    ...PLATFORMS,
    ENTRANCE.roof,
    {
      ...rect(
        scene === 'interior' ? ENTRANCE.gate.x - 10 : ENTRANCE.gate.x + ENTRANCE.gate.w - 2,
        WORLD.ground - 200,
        12,
        200,
      ),
      id: 'doorway-threshold',
    },
    { ...ENTRANCE.gate, y: ENTRANCE.gate.y - entrance.progress * (ENTRANCE.gate.h + 18) },
  ];
}
export function resolvePyramidWalls(p) {
  const left = leftWall(p.y) + 8,
    right = rightWall(p.y) - 8;
  if (p.x < left && !(p.y + p.h > WORLD.ground - 4 && p.x < ENTRANCE.insideX + 50)) {
    p.x = left;
    p.vx = Math.max(0, p.vx);
  }
  if (p.x + p.w > right) {
    p.x = right - p.w;
    p.vx = Math.min(0, p.vx);
  }
}
