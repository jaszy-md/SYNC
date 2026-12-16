export const ANUBIS = Object.freeze({
  interaction: { x: 1270, y: 2520, w: 160, h: 80 },
  statue: { x: 1210, y: 2600 },
  upperDoor: { x: 1730, y: 2216, w: 90, h: 120 },
  steps: Array.from({ length: 4 }, (_, i) => ({
    x: 1460 + i * 75,
    y: 2534 - i * 66,
    w: 110,
    h: 22,
    id: 'anubis-step-' + i,
  })),
  landing: { x: 1710, y: 2336, w: 140, h: 24, id: 'anubis-landing' },
  stableTime: 1.15,
  syncTime: 2.8,
});
export const SCALE_ITEMS = [
  [
    { id: 'feather', kind: 'feather', name: 'Veer', weight: 1 },
    { id: 'pebble', kind: 'stone', name: 'Kleine steen', weight: 4 },
    { id: 'jar', kind: 'jar', name: 'Beschilderde kruik', weight: 7 },
    { id: 'ankh', kind: 'riverstone', name: 'Riviersteen', weight: 5 },
    { id: 'scarab', kind: 'copperCoins', name: 'Drie koperen munten', weight: 3 },
    { id: 'gold', kind: 'gold', name: 'Goudstaaf', weight: 12 },
  ],
  [
    { id: 'plumes', kind: 'feathers', name: 'Twee veren', weight: 2 },
    { id: 'boulder', kind: 'boulder', name: 'Grote steen', weight: 11 },
    { id: 'coins', kind: 'coins', name: 'Gouden munten', weight: 6 },
    { id: 'amulet', kind: 'filledJar', name: 'Gevulde kruik', weight: 8 },
    { id: 'coffin', kind: 'wideGold', name: 'Brede goudstaaf', weight: 15 },
    { id: 'jackal', kind: 'heavyBoulder', name: 'Zwaar rotsblok', weight: 17 },
  ],
];
export const scaleHome = (owner, index) => ({
  x: (owner ? 760 : 70) + (index % 2) * 130,
  y: 145 + Math.floor(index / 2) * 106,
});
export const scalePan = (owner, angle) => ({
  x: 480 + (owner ? 135 : -135) * Math.cos(angle),
  y: 315 + (owner ? 135 : -135) * Math.sin(angle),
});
export function balancedSelections(items = SCALE_ITEMS) {
  const subsets = (list) =>
    Array.from({ length: 2 ** list.length - 1 }, (_, i) =>
      list.map((_, j) => j).filter((j) => (i + 1) & (1 << j)),
    );
  for (const left of subsets(items[0]))
    for (const right of subsets(items[1]))
      if (
        left.reduce((n, i) => n + items[0][i].weight, 0) ===
        right.reduce((n, i) => n + items[1][i].weight, 0)
      )
        return [left, right];
  return null;
}
