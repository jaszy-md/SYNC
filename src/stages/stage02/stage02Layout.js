import { WORLD } from '../../shared/gate/gateLayout.js';
export { WORLD, GATE, INTRO_RUNES } from '../../shared/gate/gateLayout.js';

// Both players use the existing 500 px/s jump, 1600 px/s² gravity and 240 px/s walk.
// At the fixed simulation step this gives ~76 px of rise and ~146 px of level travel.
export const LAND = {
  entrance: { x: 0, y: WORLD.trailY, w: 320, h: 60 },
  low: { x: 320, y: 561, w: 100, h: 99 },
  lower: { x: 592, y: 531, w: 96, h: 129 },
  nearBank: { x: 688, y: 483, w: 164, h: 177 },
  farBank: { x: 1066, y: 475, w: 134, h: 185 },
};

export const CROSSING = {
  left: LAND.nearBank.x + LAND.nearBank.w,
  right: LAND.farBank.x,
  mechanism: { x: 815, y: LAND.nearBank.y },
};

const logEdge = LAND.low.x + LAND.low.w;
// The 172 px gap and 30 px higher shore exceed a running jump, including player width.
export const QUICKSAND = { x: logEdge, y: 588, w: LAND.lower.x - logEdge };
export const PARKOUR_VINE = { x: logEdge - 10, y: 255, length: 190, swingPlayerId: 1 };

// Task 02 – De Windtempel. Gameplay geometry only; windTempleView reads these rectangles.
// Jump: ~78 px rise, ~150 px level travel. Every ledge is out of jump reach from below,
// so only the wind (small Agility) or the hauled vine (Strength) gets a player up.
export const WIND_TEMPLE = {
  // Small Agility stays small inside this zone and grows back on the temple ledge.
  zone: { x: LAND.nearBank.x, y: 40, w: 372, h: WORLD.height - 40 },
  rune: { x: 812, y: LAND.nearBank.y - 40, w: 24, h: 40 },
  // Stepping stone at the top of the left current.
  ledgeB: { x: 812, y: 262, w: 172, h: 14 },
  ledge: { x: 1060, y: 170, w: 140, h: 16 },
  beam: { x: 812, y: 120, w: 248, h: 12 },
  // Left pipe: rises out of the ground beside the shrink rune and ends just above it,
  // pointing up. It is clogged; a shrunk Agility can jump into the mouth to clean it.
  pipe: [
    [788, 660],
    [788, 479],
  ],
  mouth: { x: 777, y: 475, w: 22, h: 8 },
  // Where Agility hangs on the rope inside the pipe during the entry animation.
  hang: { x: 788, y: 540 },
  // Clogs visible through the pipe, in the order Agility meets them from the mouth.
  clogSpots: [
    [788, 525],
    [788, 600],
  ],
  // Right pipe: comes straight out of the facility wall and points up. Always blows.
  wallPipe: [
    [1132, 420],
    [1018, 420],
    [1018, 400],
  ],
  // Currents lift a small player until their feet reach the top of the region.
  vents: [
    {
      outlet: { x: 770, y: 475, w: 36, h: 8 },
      current: { x: 770, y: 240, w: 36, h: LAND.nearBank.y - 240 },
      clogged: true,
    },
    {
      outlet: { x: 1000, y: 396, w: 36, h: 8 },
      current: { x: 990, y: 148, w: 56, h: 400 - 148 },
      clogged: false,
    },
  ],
  lier: { x: 812, y: 72, w: 26, h: 48 },
  rope: { x: 798, top: 64, down: 471, up: 78 },
  // Stage 1 portal arch (64x90 native) at 0.78 scale; visible but dormant from the start.
  portal: { x: 1140, y: 100, w: 50, h: 70 },
  // Each vent's air route, for the flowing particles.
  ducts: [
    [
      [788, 660],
      [788, 479],
    ],
    [
      [1132, 420],
      [1018, 420],
      [1018, 400],
    ],
  ],
};
