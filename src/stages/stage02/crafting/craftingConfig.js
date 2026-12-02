export const CRAFT_STATES = Object.freeze({
  AVAILABLE: 'available',
  INTRO: 'intro',
  PLANKS: 'planks',
  CONNECTORS: 'connectors',
  NAILS: 'nails',
  HAMMER: 'hammer',
  COMPLETE: 'complete',
  DELIVERED: 'delivered',
});
export const CRAFT_STEPS = [
  { state: 'planks', label: 'Planken', instruction: 'Sleep de planken naar de juiste positie.' },
  { state: 'connectors', label: 'Verbindingen', instruction: 'Plaats de verbindingsstukken.' },
  {
    state: 'nails',
    label: 'Spijkers',
    instruction: 'Plaats de spijkers op de bevestigingspunten.',
  },
  {
    state: 'hammer',
    label: 'Vasttimmeren',
    instruction: 'Pak de hamer. Hef hem op en sla omlaag op elke spijker.',
  },
];
export const BENCH = { width: 960, height: 500 };
export const CLOSE = { x: 814, y: 20, w: 122, h: 36 };
export const MATERIALS = { x: 655, y: 485, w: 36, h: 46 };
export const MATERIAL_POSES = [
  { x: 652, y: 474, angle: -1.3, w: 118, h: 12 },
  { x: 669, y: 477, angle: -1.39, w: 110, h: 12 },
];
export const HAMMER_HOME = { x: 824, y: 368 };
export const HITS_REQUIRED = 3;
export const SNAP_DISTANCE = 38;
export function createCraftParts() {
  return [
    {
      id: 'plank-a',
      kind: 'plank',
      phase: 'planks',
      x: 220,
      y: 200,
      angle: -0.1,
      w: 245,
      h: 112,
      target: { x: 250, y: 265 },
    },
    {
      id: 'plank-b',
      kind: 'plank',
      phase: 'planks',
      x: 460,
      y: 365,
      angle: 0.12,
      w: 245,
      h: 112,
      target: { x: 495, y: 265 },
    },
    ...[225, 305].map((y, i) => ({
      id: `connector-${i}`,
      kind: 'connector',
      phase: 'connectors',
      x: 824,
      y: 174 + i * 44,
      angle: 0,
      w: 110,
      h: 20,
      target: { x: 372.5, y },
    })),
    ...[
      [338, 225],
      [408, 225],
      [338, 305],
      [408, 305],
    ].map(([x, y], i) => ({
      id: `nail-${i}`,
      kind: 'nail',
      phase: 'nails',
      x: 772 + i * 34,
      y: 296,
      angle: 0,
      w: 24,
      h: 36,
      target: { x, y },
      hits: 0,
      armed: false,
    })),
  ].map((part) => ({
    ...part,
    home: { x: part.x, y: part.y, angle: part.angle },
    placed: false,
    feedback: 0,
  }));
}
export function benchFrame(world) {
  const scale = Math.min((world.width * 0.78) / BENCH.width, (world.height * 0.78) / BENCH.height);
  return {
    x: (world.width - BENCH.width * scale) / 2,
    y: (world.height - BENCH.height * scale) / 2,
    scale,
  };
}
export function nailHead(nail) {
  return nail.target.y - 24 * (1 - nail.hits / HITS_REQUIRED);
}
export function contains(point, rect) {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.w &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.h
  );
}
