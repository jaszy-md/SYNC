// Active Stage 03 foundation. Previous puzzle layouts stay in stage03Layout.js for reuse.
export const WORLD = { width: 3000, height: 2760, ground: 2600, top: 900 };
export const PYRAMID = {
  left: 580,
  right: 2780,
  center: 1680,
  tip: 1150,
  ground: WORLD.ground,
  wall: 22,
};
export const rect = (x, y, w, h = 22) => ({ x, y, w, h });
export const leftWall = (y) =>
  PYRAMID.center -
  ((y - PYRAMID.tip) / (PYRAMID.ground - PYRAMID.tip)) * (PYRAMID.center - PYRAMID.left);
export const rightWall = (y) => 2 * PYRAMID.center - leftWall(y);
export const ENTRANCE = {
  lever: rect(640, 2540, 38, 60),
  wheel: rect(540, 2540, 50, 60),
  gate: rect(760, 2470, 72, 130),
  roof: rect(675, 2450, 200, 22),
  insideX: 860,
};
export const LEVELS = [2600, 2340, 2080, 1820, 1560];
const stair = (id, x0, x1, bottom, top) => {
  const steps = Math.ceil((bottom - top) / 8);
  const rise = (bottom - top) / steps;
  const surfaceY = (x) => {
    const t = Math.max(0, Math.min(1, (x - x0) / (x1 - x0)));
    return bottom - Math.floor(t * steps + 1e-7) * rise;
  };
  return {
    id,
    x: Math.min(x0, x1) - 30,
    y: top,
    w: Math.abs(x1 - x0) + 60,
    h: bottom - top,
    x0,
    x1,
    bottom,
    steps,
    rise,
    surfaceY,
    slope: (top - bottom) / (x1 - x0),
  };
};
export const STAIRS = [
  stair('stair-1', 900, 1100, 2600, 2340),
  stair('stair-2', 1160, 1360, 2340, 2080),
  stair('stair-3', 1420, 1620, 2080, 1820),
  stair('stair-4', 1680, 1880, 1820, 1560),
];
const oneWay = (r) => ({ ...r, surfaceY: () => r.y, slope: 0 });
export const FLOORS = [rect(0, WORLD.ground, WORLD.width, WORLD.height - WORLD.ground)];
STAIRS.forEach((s, i) => {
  const y = LEVELS[i + 1],
    lo = leftWall(y - 60) + 34,
    hi = rightWall(y - 60) - 34;
  const gapLo = Math.min(s.x0, s.x1) - 20,
    gapHi = Math.max(s.x0, s.x1) + 20;
  if (gapLo - lo > 30) FLOORS.push(rect(lo, y, gapLo - lo));
  if (hi - gapHi > 30) FLOORS.push(rect(gapHi, y, hi - gapHi));
  FLOORS.push(oneWay(rect(s.x1 - 30, y, 60)));
});
// Empty room envelopes are design space only: no task, collectible or exit is instantiated.
export const RESERVED_AREAS = Object.freeze([
  { id: 'anubis', floor: 1 },
  { id: 'task-two', floor: 2 },
  { id: 'traps', floor: 3 },
  { id: 'hidden-chamber', floor: 0 },
  { id: 'exits', floor: 4 },
]);
export const TOUR = [
  { x: 880, y: 2600, offset: -30 },
  ...STAIRS.flatMap((s) => {
    const dir = Math.sign(s.x1 - s.x0);
    return [
      { x: s.x0 - dir * 20, y: s.bottom, offset: -dir * 20 },
      { x: s.x1 + dir * 10, y: s.y, offset: -dir * 20 },
    ];
  }),
  { x: 1870, y: 1560, offset: 20 },
];
export function foundationSolids(entrance) {
  return [
    ...FLOORS,
    ...STAIRS,
    ENTRANCE.roof,
    { ...ENTRANCE.gate, y: ENTRANCE.gate.y - entrance.progress * (ENTRANCE.gate.h + 18) },
  ];
}
export function resolvePyramidWalls(p) {
  const left = leftWall(p.y) + PYRAMID.wall,
    right = rightWall(p.y) - PYRAMID.wall;
  if (p.x < left) {
    p.x = left;
    p.vx = Math.max(0, p.vx);
  }
  if (p.x + p.w > right) {
    p.x = right - p.w;
    p.vx = Math.min(0, p.vx);
  }
}
