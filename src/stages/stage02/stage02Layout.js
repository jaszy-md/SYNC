export const WORLD = { width: 1200, height: 660, trailY: 600 };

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

// Task 02 – De Windtempel. Gameplay geometry only; windTempleView reads these rectangles.
// Jump: ~78 px rise, ~150 px level travel. Every ledge is out of jump reach from below,
// so only the wind (small Agility) or the hauled vine (Strength) gets a player up.
export const WIND_TEMPLE = {
  // Small Agility stays small inside this zone and grows back on the temple ledge.
  zone: { x: LAND.nearBank.x, y: 40, w: 372, h: WORLD.height - 40 },
  rune: { x: 812, y: LAND.nearBank.y - 40, w: 24, h: 40 },
  ledgeA: { x: 700, y: 360, w: 66, h: 14 },
  ledgeB: { x: 916, y: 262, w: 74, h: 14 },
  ledge: { x: 1060, y: 170, w: 140, h: 16 },
  // Carries the temple ledge and walls off the far bank, so nobody slips underneath.
  pillar: { x: 1060, y: 186, w: 18, h: LAND.farBank.y - 186 },
  beam: { x: 812, y: 120, w: 248, h: 12 },
  // Air source: an exhaust hood in the facility wall on the right. Its see-through pipe
  // crosses the chasm, runs through the near bank and ends just above the ground beside the
  // shrink rune, pointing up. A shrunk Agility can jump into that mouth.
  hood: { x: 1110, y: 380, w: 56, h: 36 },
  pipe: [
    [1110, 398],
    [860, 398],
    [860, 600],
    [788, 600],
    [788, 466],
  ],
  mouth: { x: 777, y: 462, w: 22, h: 8 },
  // Where Agility hangs on the rope inside the riser during the entry animation.
  hang: { x: 788, y: 560 },
  // Clogs visible through the pipe, in the order Agility meets them from the mouth.
  clogSpots: [
    [788, 540],
    [824, 600],
    [860, 470],
  ],
  // Strength's heavy distributor valve on a stub of the same pipe.
  valveStub: [
    [788, 600],
    [730, 600],
    [730, 466],
  ],
  valve: { x: 730, y: 452, r: 12 },
  // Currents lift a small player until their feet reach the top of the region.
  vents: [
    {
      symbol: 'feather',
      outlet: { x: 770, y: LAND.nearBank.y - 5, w: 36, h: 5 },
      current: { x: 770, y: 350, w: 36, h: LAND.nearBank.y - 350 },
      push: 0,
    },
    {
      symbol: 'wave',
      outlet: { x: CROSSING.left, y: 552, w: 24, h: 14 },
      current: { x: 872, y: 252, w: 40, h: 320 },
      push: 0,
    },
    {
      symbol: 'sun',
      outlet: { x: 1042, y: 272, w: 18, h: 22 },
      current: { x: 994, y: 160, w: 66, h: 116 },
      push: 150,
    },
  ],
  lier: { x: 812, y: 72, w: 26, h: 48 },
  rope: { x: 798, top: 64, down: 471, up: 78 },
  // Stage 1 portal arch (64x90 native) at 0.78 scale; visible but dormant from the start.
  portal: { x: 1140, y: 100, w: 50, h: 70 },
  // Each vent's air route from the hood, for the flowing particles.
  ducts: [
    [
      [1110, 398],
      [860, 398],
      [860, 600],
      [788, 600],
      [788, 466],
    ],
    [
      [1110, 398],
      [860, 398],
      [860, 552],
    ],
    [
      [1150, 380],
      [1150, 283],
      [1060, 283],
    ],
  ],
};
