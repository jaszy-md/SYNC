import { ANUBIS } from '../anubisConfig.js';
import { rect } from '../foundationLayout.js';

// Three areas above the Anubis room, in the same pyramid coordinates. Each fits one screen.
export const LEFT = 732,
  RIGHT = 1908;
export const GALLERY = {
  floor: 1340,
  camera: 1110,
  door: rect(1310, 1220, 90, 120),
  staff: rect(1195, 1310, 60, 30),
  // The regular route on the left: visible steps to a door, freed by taking the staff.
  // High and thin enough to walk under, so nobody gets stuck on the floor behind them.
  steps: [rect(1040, 1268, 110, 16), rect(955, 1204, 110, 16), rect(870, 1140, 110, 16)],
  landing: rect(740, 1076, 130, 24),
  upperDoor: rect(765, 956, 84, 120),
  // The hidden route on the right: a saw in a narrow gate, then a floor that gives way.
  sawWall: rect(1490, 780, 60, 460),
  sawCore: rect(1508, 1240, 24, 100),
  saw: { x: 1520, y: 1292, r: 45 },
  weakFloor: rect(1600, 1340, 260, 24),
};
export const CHAMBER = {
  floor: 1942,
  camera: 1669,
  image: rect(720, 1332, 1200, 675),
  // The coffin stands on the floor itself, so the mummy simply walks out of it.
  coffin: { x: 1320, h: 205, bottom: 1950 },
  // A stepping route on both sides: every ledge is high enough to land on his head, and the
  // low ones are thin enough to walk under.
  ledges: [
    rect(770, 1876, 110, 10),
    rect(960, 1814, 110, 14),
    rect(1130, 1876, 100, 10),
    rect(1410, 1876, 100, 10),
    rect(1570, 1814, 110, 14),
    rect(1760, 1876, 110, 10),
  ],
  spawn: [900, 960],
  chest: rect(1283, 1896, 74, 46),
  gems: [1120, 1220, 1320, 1420, 1520],
  gemY: 1850,
  // Readable plates on the wall; a stone hangs in front of two of them.
  plates: [
    { ...rect(1200, 1556, 240, 78), stone: false },
    { ...rect(895, 1646, 240, 78), stone: true },
    { ...rect(1505, 1646, 240, 78), stone: true },
  ],
  exit: rect(1283, 1759, 90, 120),
  exitReach: rect(1273, 1862, 110, 80),
};
export const TERRACE = {
  floor: 680,
  camera: 470,
  doors: {
    left: rect(1010, 560, 90, 120),
    chamber: rect(1540, 560, 90, 120),
    top: rect(1780, 560, 90, 120),
    // Appears behind the statue when the altar falls through the roof.
    level2: rect(1275, 560, 90, 120),
  },
  groove: { from: 1660, to: 1738 },
};
// The real tip of the pyramid, cut off flat around the altar.
export const SUMMIT = {
  floor: -60,
  camera: -270,
  width: 460,
  hatch: rect(1130, -180, 90, 120),
  altar: rect(1260, -150, 120, 90),
};
// Per floor: a group of seven together in a corner, and loose ones. [x, height]
export const POTS = {
  gallery: {
    group: [
      [752, 48],
      [774, 42],
      [796, 54],
      [820, 44],
      [842, 50],
      [866, 42],
      [888, 47],
    ],
    loose: [
      [1000, 46],
      [1432, 42],
      [1580, 50],
    ],
  },
  chamber: {
    group: [
      [750, 50],
      [772, 42],
      [793, 54],
      [816, 44],
      [838, 48],
      [861, 42],
      [883, 52],
    ],
    loose: [
      [1090, 44],
      [1700, 50],
      [1880, 46],
    ],
  },
  terrace: {
    group: [
      [752, 46],
      [774, 52],
      [797, 42],
      [819, 50],
      [842, 44],
      [864, 54],
      [887, 42],
    ],
    loose: [
      [1150, 48],
      [1405, 44],
      [1500, 50],
    ],
  },
};
export const ENTRY = ANUBIS.upperDoor;
export const TOMB_LAMPS = [
  { x: 915, y: 1030 },
  { x: 1170, y: 1165 },
  { x: 1445, y: 1165 },
  { x: 900, y: 500 },
  { x: 1180, y: 505 },
  { x: 1460, y: 505 },
  { x: 1700, y: 500 },
];
export const slab = (y) => rect(LEFT - 20, y, RIGHT - LEFT + 40, 24);
