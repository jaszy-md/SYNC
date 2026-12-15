export const WORLD = { width: 1200, height: 3160, ground: 3000 };
export const ROOMS = ['exterior', 'counterweight', 'solar', 'secret', 'chamber'];
export const TITLES = {
  exterior: 'THE FORGOTTEN ENTRANCE',
  counterweight: 'DE GROTE STIJGSCHACHT',
  solar: 'THE CURSE OF THE PHARAOH',
  secret: 'THE HIDDEN TOMB',
  chamber: 'THE GATE BETWEEN WORLDS',
};
export const ELEVATION = { exterior: 0, counterweight: 12, solar: 28, secret: 20, chamber: 56 };
export const rect = (x, y, w, h = 18) => ({ x, y, w, h });
export const floor = rect(0, 3000, 1200, 160);
export const ENTRANCE = {
  winch: rect(845, 2940, 45, 60),
  clue: rect(510, 2940, 40, 60),
  bench: rect(780, 2940, 50, 60),
  gate: rect(1050, 2300, 150, 700),
  parts: [rect(200, 2960, 35, 40), rect(370, 2960, 35, 40), rect(650, 2960, 35, 40)],
};
export const COUNTERWEIGHT = {
  winch: rect(290, 2435, 44, 45),
  lift: rect(430, 2465, 100, 15),
  ledge: rect(530, 2250, 620, 24),
  latch: rect(875, 2210, 40, 40),
};
function stairs(prefix, from, to, x = 980) {
  const result = [];
  for (let y = from - 60, i = 0; y > to; y -= 60, i++)
    result.push({ ...rect(x + (i % 2) * 110, y, 100), id: prefix + i });
  result.push({ ...rect(x - 100, to, 100), id: prefix + 'end' });
  return result.map((r) => ({ ...r, surfaceY: () => r.y, slope: 0 }));
}
export const ENTRY_STAIRS = stairs('entry', 3000, 2480);
export const ASCENT_STAIRS = stairs('ascent', 2250, 1680);
export const CROWN_STAIRS = stairs('crown', 1320, 760, 880);
export const TOMB_RECOVERY = stairs('tomb-return', 2480, 2120, 220);
export const SOLAR = {
  staff: rect(175, 1620, 40, 60),
  coffin: rect(540, 1535, 85, 145),
  altar: rect(650, 1620, 65, 60),
  clue: rect(1010, 1270, 40, 50),
  bridgeSwitch: rect(930, 1270, 45, 50),
  steps: [
    rect(200, 1620, 100),
    rect(300, 1560, 100),
    rect(400, 1500, 110),
    rect(540, 1440, 100),
    rect(660, 1440, 100),
    rect(820, 1380, 100),
    rect(930, 1320, 130),
  ],
  relics: [rect(435, 1460, 30, 40), rect(690, 1400, 30, 40), rect(980, 1280, 30, 40)],
  heavy: rect(685, 1340, 70, 100),
  curseGate: rect(820, 1180, 300, 35),
  spikes: rect(580, 1655, 440, 25),
  code: ['eye', 'sun', 'wave'],
};
export const SECRET = {
  crack: rect(245, 1630, 35, 50),
  seal: { ...rect(185, 1620, 25, 25), kind: 'secret-door' },
  exit: rect(330, 2060, 180, 60),
  wheel: rect(450, 1950, 40, 50),
  gem: rect(530, 1900, 30, 40),
  steps: [rect(330, 2060, 100), rect(430, 2000, 110), rect(500, 1940, 130)],
};
export const CHAMBER_LAYOUT = {
  contacts: [rect(450, 710, 45, 50), rect(650, 710, 45, 50)],
  regular: rect(940, 630, 65, 130),
  alternate: rect(810, 630, 65, 130),
  mechanism: rect(550, 700, 60, 60),
  clue: rect(410, 700, 40, 60),
};
export const LANDINGS = [
  floor,
  rect(0, 2480, 880, 45),
  COUNTERWEIGHT.ledge,
  rect(120, 1680, 760, 45),
  ...SOLAR.steps,
  rect(120, 2120, 150, 30),
  ...SECRET.steps,
  rect(320, 760, 480, 45),
  { ...rect(800, 760, 210, 45), surfaceY: () => 760, slope: 0 },
  ...ENTRY_STAIRS,
  ...ASCENT_STAIRS,
  ...CROWN_STAIRS,
];
export const zoneFor = (p) =>
  p.y > 2700
    ? 'exterior'
    : p.x < 570 && p.y > 1760 && p.y < 2200
      ? 'secret'
      : p.y > 2140
        ? 'counterweight'
        : p.y > 900
          ? 'solar'
          : 'chamber';
export const roomDoor = (room) =>
  room === 'exterior'
    ? rect(1080, 2880, 70, 120)
    : room === 'counterweight'
      ? rect(1080, 2130, 70, 120)
      : rect(940, 630, 65, 130);
export function worldSolids(stage) {
  let blocks = LANDINGS.filter((s) => s !== COUNTERWEIGHT.ledge);
  if (stage.secret.discovered)
    blocks = blocks
      .filter((s) => s.y !== 1680)
      .concat(rect(120, 1680, 30, 45), rect(520, 1680, 360, 45));
  blocks.push(COUNTERWEIGHT.ledge, { ...COUNTERWEIGHT.lift, y: stage.counterweight.liftY });
  if (!stage.entrance.done) blocks.push(ENTRANCE.gate);
  if (!stage.counterweight.done) blocks.push(rect(970, 1700, 230, 500));
  if (!stage.solar.done) blocks.push(SOLAR.curseGate);
  if (stage.solar.heavy < 1)
    blocks.push({ ...SOLAR.heavy, x: SOLAR.heavy.x + stage.solar.heavy * 95 });
  if (stage.secret.bridge) blocks.push(rect(240, 2120, 180));
  if (stage.secret.discovered) blocks.push(...TOMB_RECOVERY);
  if (stage.solar.bridgeOpen) blocks.push(rect(750, 1380, 80));
  if (stage.secret.done) {
    blocks = blocks.filter(
      (r) => !((r.x === 500 && r.y === 1940) || (r.x === 400 && r.y === 1500)),
    );
    blocks.push({
      ...rect(330, stage.secret.liftY, 180, 15),
      surfaceY: () => stage.secret.liftY,
      slope: 0,
    });
  }
  return blocks.filter((s) => !stage.floors?.isOpen(s));
}
export const roomSolids = () => LANDINGS;
