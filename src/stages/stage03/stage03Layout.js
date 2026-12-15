export const WORLD = { width: 1200, height: 660, ground: 580 };
export const floor = { x: 0, y: WORLD.ground, w: WORLD.width, h: 80 };
export const ROOMS = ['exterior', 'counterweight', 'solar', 'chamber', 'secret'];
export const TITLES = {
  exterior: 'DE STILLE PIRAMIDE',
  counterweight: 'DE GROTE STIJGSCHACHT',
  solar: 'DE ZONNEGALERIJ',
  chamber: 'KAMER VAN DE DRIE STERREN',
  secret: 'HET VERGETEN GRAF',
};
export const door = { x: 1080, y: 460, w: 70, h: 120 };
export const ENTRANCE = {
  steps: [
    { x: 430, y: 520, w: 90, h: 60 },
    { x: 520, y: 460, w: 90, h: 18 },
    { x: 610, y: 400, w: 230, h: 22 },
  ],
  winch: { x: 865, y: 535, w: 42, h: 45 },
  locks: [
    { x: 650, y: 355, w: 36, h: 45 },
    { x: 765, y: 355, w: 36, h: 45 },
  ],
};
export const COUNTERWEIGHT = {
  winch: { x: 290, y: 535, w: 44, h: 45 },
  lift: { x: 430, y: 565, w: 100, h: 15 },
  ledge: { x: 530, y: 350, w: 620, h: 24 },
  latch: { x: 875, y: 310, w: 40, h: 40 },
};
export const ELEVATION = { exterior: 0, counterweight: 12, solar: 28, secret: 40, chamber: 56 };
export const roomDoor = (room) =>
  room === 'counterweight' ? { ...door, y: 230 } : room === 'solar' ? { ...door, y: 40 } : door;
export const SOLAR = {
  steps: [
    { x: 200, y: 520, w: 90, h: 60 },
    { x: 290, y: 460, w: 90, h: 18 },
    { x: 380, y: 400, w: 105, h: 18 },
    { x: 520, y: 340, w: 105, h: 18 },
    { x: 660, y: 280, w: 105, h: 18 },
    { x: 800, y: 220, w: 105, h: 18 },
    { x: 940, y: 160, w: 210, h: 24 },
  ],
  spikes: { x: 555, y: 554, w: 480, h: 26 },
  code: ['eye', 'sun', 'wave'],
  stations: [
    { x: 420, y: 350, w: 40, h: 50 },
    { x: 680, y: 230, w: 40, h: 50 },
    { x: 960, y: 110, w: 40, h: 50 },
  ],
  gates: [
    { x: 632, y: 130, w: 20, h: 450 },
    { x: 876, y: 130, w: 20, h: 450 },
    { x: 1040, y: 130, w: 20, h: 450 },
  ],
  targets: [
    { x: 580, y: 290, w: 36, h: 36 },
    { x: 825, y: 170, w: 36, h: 36 },
    { x: 1000, y: 110, w: 30, h: 36 },
  ].map((t, index) => ({ ...t, index, kind: 'solar' })),
};
export const SECRET = {
  crack: { x: 940, y: 110, w: 38, h: 50 },
  seal: { x: 1000, y: 115, w: 24, h: 24, kind: 'secret-door' },
  wheel: { x: 350, y: 535, w: 45, h: 45 },
  arch: { x: 630, y: 400, w: 480, h: 24 },
  steps: [
    { x: 450, y: 520, w: 90, h: 60 },
    { x: 540, y: 460, w: 90, h: 18 },
  ],
  targets: [
    { x: 745, y: 335, w: 30, h: 30 },
    { x: 945, y: 335, w: 30, h: 30 },
  ].map((t, index) => ({ ...t, index, kind: 'secret' })),
  lid: { x: 820, y: 300, w: 65, h: 100 },
  gem: { x: 1030, y: 356, w: 30, h: 44 },
  exit: { x: 20, y: 460, w: 65, h: 120 },
};
export function roomSolids(room, liftY = 565, lid = 0, matched = 0) {
  if (room === 'exterior') return [floor, ...ENTRANCE.steps];
  if (room === 'counterweight')
    return [floor, { ...COUNTERWEIGHT.lift, y: liftY }, COUNTERWEIGHT.ledge];
  if (room === 'solar') return [floor, ...SOLAR.steps, ...SOLAR.gates.slice(matched)];
  if (room === 'secret')
    return [floor, ...SECRET.steps, SECRET.arch, { ...SECRET.lid, y: SECRET.lid.y - lid * 110 }];
  return [floor];
}
