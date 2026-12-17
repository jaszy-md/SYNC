// Interior geometry and saved test course. The playable stage starts without test beams.
export const WORLD = { width: 3300, height: 2760, ground: 2600, top: -700 };
export const PYRAMID = { left: 580, right: 3100, center: 1840, tip: 1150, ground: 2600, wall: 22 };
export const INTERIOR = { left: 720, right: 1920, center: 1320, floorHeight: 660, floors: 5 };
export const rect = (x, y, w, h = 16) => ({ x, y, w, h });
export const LEVELS = Array.from(
  { length: INTERIOR.floors },
  (_, i) => WORLD.ground - i * INTERIOR.floorHeight,
);
// Rendering and collisions share one fixed world-space pyramid, including its apex.
export const CROWN = { tip: -420, slope: 0.64 };
export const outerHalfWidth = (y) => Math.max(0, (y - CROWN.tip) * CROWN.slope);
export const interiorHalfWidth = (y) => Math.min(588, outerHalfWidth(y));
export const leftWall = (y) => INTERIOR.center - interiorHalfWidth(y);
export const rightWall = (y) => INTERIOR.center + interiorHalfWidth(y);
export const exteriorLeftWall = (y) =>
  PYRAMID.center -
  ((y - PYRAMID.tip) / (PYRAMID.ground - PYRAMID.tip)) * (PYRAMID.center - PYRAMID.left);
export const ENTRANCE = {
  lever: rect(810, 2540, 38, 60),
  wheel: rect(710, 2540, 50, 60),
  gate: rect(940, 2450, 96, 150),
  roof: rect(910, 2430, 156, 22),
  innerGate: rect(760, 2470, 72, 130),
  exteriorLimit: 1350,
  insideX: 860,
  innerHeader: rect(744, 2460, 104, 18),
};
export const GROUND = rect(0, WORLD.ground, WORLD.width, WORLD.height - WORLD.ground);
// Saved temporary test layout, inactive in the default Stage 03.
// Solid rectangular beams: top, underside and side collisions use shared physics.
// Ten attainable 66-pixel jumps span one full 660-pixel-high floor.
export const PLATFORMS = Array.from({ length: (INTERIOR.floors - 1) * 10 }, (_, i) => {
  const step = i + 1,
    cycle = step % 8,
    col = cycle <= 4 ? cycle : 8 - cycle,
    y = WORLD.ground - step * 66;
  // Keep enough room beside each beam to step off and descend inside the sloping walls.
  const width = 140;
  const x = Math.max(
    leftWall(y - 56) + 64,
    Math.min(
      step === (INTERIOR.floors - 1) * 10
        ? INTERIOR.center - width / 2
        : INTERIOR.center - 410 + col * 170,
      rightWall(y - 56) - width - 64,
    ),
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
export function foundationSolids(entrance, scene = 'exterior', platforms = []) {
  return [
    GROUND,
    ...platforms,
    scene === 'interior' ? ENTRANCE.innerHeader : ENTRANCE.roof,
    {
      ...rect(
        scene === 'interior' ? ENTRANCE.innerGate.x - 10 : ENTRANCE.exteriorLimit,
        scene === 'interior' ? ENTRANCE.innerGate.y : 2300,
        12,
        scene === 'interior' ? ENTRANCE.innerGate.h : 300,
      ),
      id: 'doorway-threshold',
    },
    // The entrance is in the back wall: players can walk in front of it to the relief.
    // Entering remains an explicit joint interaction, never a horizontal scene trigger.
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
