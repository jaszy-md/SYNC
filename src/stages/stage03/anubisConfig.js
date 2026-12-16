export const ANUBIS = Object.freeze({
  interaction: { x: 1270, y: 2520, w: 160, h: 80 },
  statue: { x: 1210, y: 2600 },
  gate: { x: 1740, y: 2380, w: 84, h: 220 },
  stableTime: 1.15,
  syncTime: 2.8,
});
export const SCALE_ITEMS = [
  [
    { id: 'feather', kind: 'feather', name: 'Veer', weight: 1 },
    { id: 'pebble', kind: 'stone', name: 'Kleine steen', weight: 4 },
    { id: 'jar', kind: 'jar', name: 'Beschilderde kruik', weight: 7 },
    { id: 'ankh', kind: 'ankh', name: 'Ankh', weight: 5 },
    { id: 'scarab', kind: 'scarab', name: 'Scarabee', weight: 3 },
    { id: 'gold', kind: 'gold', name: 'Goudstaaf', weight: 12 },
  ],
  [
    { id: 'plumes', kind: 'feathers', name: 'Twee veren', weight: 2 },
    { id: 'boulder', kind: 'boulder', name: 'Grote steen', weight: 11 },
    { id: 'coins', kind: 'coins', name: 'Gouden munten', weight: 6 },
    { id: 'amulet', kind: 'amulet', name: 'Oogamulet', weight: 8 },
    { id: 'coffin', kind: 'coffin', name: 'Kleine sarcofaag', weight: 15 },
    { id: 'jackal', kind: 'anubis', name: 'Anubisbeeldje', weight: 17 },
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
