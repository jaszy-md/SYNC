export const WORLD = { width: 1200, height: 660, trailY: 600 };

// Both players use the existing 500 px/s jump, 1600 px/s² gravity and 240 px/s walk.
// At the fixed simulation step this gives ~76 px of rise and ~146 px of level travel.
export const LAND = {
  entrance: { x: 0, y: WORLD.trailY, w: 320, h: 60 },
  low: { x: 320, y: 561, w: 100, h: 99 },
  lower: { x: 592, y: 531, w: 96, h: 129 },
  nearBank: { x: 688, y: 483, w: 164, h: 177 },
  perch: { x: 749, y: 415, w: 66, h: 11 },
  farBank: { x: 1066, y: 475, w: 134, h: 185 },
};

export const CROSSING = {
  left: LAND.nearBank.x + LAND.nearBank.w,
  right: LAND.farBank.x,
  mechanism: { x: 815, y: LAND.nearBank.y },
  vine: { x: 784, y: 272, length: 112 },
};

const logEdge = LAND.low.x + LAND.low.w;
// The 172 px gap and 30 px higher shore exceed a running jump, including player width.
export const QUICKSAND = { x: logEdge, y: 588, w: LAND.lower.x - logEdge };
export const PARKOUR_VINE = { x: logEdge - 10, y: 255, length: 190, swingPlayerId: 1 };

// Ancient Jungle Energy: decorative rune stones beside the start trail, by player slot.
export const INTRO_RUNES = [
  { x: 92, y: WORLD.trailY - 46, w: 30, h: 46, color: '#5fdcff' },
  { x: 290, y: WORLD.trailY - 46, w: 30, h: 46, color: '#ffb347' },
];

// Secret task part 1 – The Forgotten Gate. Gameplay geometry only; rendering reads these rectangles.
const GATE_FOOT = 556;
export const GATE = {
  spawn: [110, 190],
  ground: { x: 0, y: WORLD.trailY, w: WORLD.width, h: 60 },
  foundation: { x: 660, y: GATE_FOOT, w: 200, h: 20 },
  pillarLeft: { x: 660, y: 296, w: 50, h: GATE_FOOT - 296 },
  pillarRight: { x: 810, y: 296, w: 50, h: GATE_FOOT - 296 },
  lintel: { x: 710, y: 296, w: 100, h: 48 },
  door: { x: 710, y: 344, w: 100, h: GATE_FOOT - 344 },
  // 24 px: fits the 40% player (22 px), never a crouched (32 px) or standing player.
  tunnel: { x: 660, y: GATE_FOOT + 20, w: 200, h: WORLD.trailY - GATE_FOOT - 20 },
  block: { x: 602, y: WORLD.trailY - 48, w: 56, h: 48 },
  blockTarget: 528,
  rune: { x: 610, y: WORLD.trailY - 40, w: 26, h: 40 },
  returnRune: { x: 872, y: WORLD.trailY - 40, w: 26, h: 40 },
  lever: { x: 440, y: WORLD.trailY - 72, w: 36, h: 72 },
  lock: { x: 962, y: WORLD.trailY - 84, w: 40, h: 84 },
};
