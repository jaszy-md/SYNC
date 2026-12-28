import { CHAMBER as C } from './tombLayout.js';

// Five gems. Which one is the true stone changes every attempt, so neither a colour nor an
// earlier attempt gives the answer away.
export const GEMS = {
  ruby: { name: 'rode', color: '#e8485a', light: '#ffb0b2' },
  sapphire: { name: 'blauwe', color: '#3f9fe6', light: '#bfe8ff' },
  amber: { name: 'oranje', color: '#f08a2c', light: '#ffdcae' },
  amethyst: { name: 'paarse', color: '#9358d6', light: '#e0c2ff' },
  emerald: { name: 'groene', color: '#38b873', light: '#bdf7d2' },
};
export const GEM_IDS = Object.keys(GEMS);
export const RIDDLE = [
  'Eén steen is echt. Elke muurplaat verraadt waar hij ligt.',
  'Lees ze samen, streep weg en kies samen.',
];

export function shuffle(items, random) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
const SLOTS = [0, 1, 2, 3, 4];
// One wall names two stones that are certainly wrong.
function exclusions(order, truth) {
  const wrong = SLOTS.filter((slot) => slot !== truth);
  return wrong.flatMap((a, i) =>
    wrong.slice(i + 1).map((b) => ({
      kind: 'not',
      gems: [order[a], order[b]],
      text: `Niet de ${GEMS[order[a]].name}, niet de ${GEMS[order[b]].name}.`,
      holds: (me) => me !== a && me !== b,
    })),
  );
}
// The other walls tell where it lies. `kind` picks the picture beside the words.
function places(order) {
  const all = [
    { kind: 'inner', text: 'Niet aan de rand.', holds: (me) => me > 0 && me < 4 },
    { kind: 'offCenter', text: 'Niet in het midden.', holds: (me) => me !== 2 },
    { kind: 'edge', text: 'Aan de rand.', holds: (me) => me === 0 || me === 4 },
  ];
  order.forEach((gem, slot) => {
    const { name } = GEMS[gem];
    const add = (kind, text, test) =>
      all.push({ kind, gems: [gem], text, holds: (me) => me !== slot && test(me) });
    add('beside', `Naast de ${name}.`, (me) => Math.abs(me - slot) === 1);
    add('apart', `Niet naast de ${name}.`, (me) => Math.abs(me - slot) > 1);
    add('left', `Links van de ${name}.`, (me) => me < slot);
    add('right', `Rechts van de ${name}.`, (me) => me > slot);
  });
  return all;
}
export const candidates = (clues) => SLOTS.filter((me) => clues.every((c) => c.holds(me)));

// Three clues that only fit one gem together, while any two still leave a doubt: every wall
// is needed, and with it both items.
export function makeRiddle(random = Math.random) {
  const order = shuffle(GEM_IDS, random),
    truth = Math.min(4, Math.floor(random() * 5)),
    rest = shuffle(
      places(order).filter((c) => c.holds(truth)),
      random,
    );
  for (const first of shuffle(exclusions(order, truth), random))
    for (let b = 0; b < rest.length; b++) {
      if (candidates([first, rest[b]]).length < 2) continue;
      for (let c = b + 1; c < rest.length; c++) {
        const clues = [first, rest[b], rest[c]];
        if (
          candidates(clues).length === 1 &&
          candidates([first, rest[c]]).length > 1 &&
          candidates([rest[b], rest[c]]).length > 1
        )
          return { order, truth, clues };
      }
    }
  throw new Error('No riddle for this order');
}

const LIFT = 0.9,
  DROP = 0.5;
// The three wall plates. Only the light of the staff makes one readable; two hang behind a
// stone that the gauntlet has to hold up meanwhile.
export class RiddleWall {
  // Plates that were lit stay free, and gems that were ruled out stay out.
  freed = [];
  out = SLOTS.map(() => false);
  holding = null;
  constructor(random) {
    this.lift = C.plates.map(({ stone }) => (stone ? 0 : 1));
    this.lit = C.plates.map(() => false);
    Object.assign(this, makeRiddle(random));
  }
  get read() {
    return this.lit.every(Boolean);
  }
  // Mica rules out one wrong gem per question, but never makes the last choice.
  crossOff() {
    const wrong = SLOTS.filter((i) => i !== this.truth && !this.out[i]);
    if (wrong.length < 2) return null;
    this.out[wrong[0]] = true;
    return this.order[wrong[0]];
  }
  near(p) {
    const i = C.plates.findIndex((r) => Math.abs(p.x + p.w / 2 - r.x - r.w / 2) < 75);
    return i >= 0 && C.plates[i].stone && !this.freed[i] ? i : null;
  }
  update(dt, holder, held) {
    const before = this.holding;
    this.holding = holder && held ? this.near(holder) : null;
    this.lift = this.lift.map((lift, i) => {
      if (!C.plates[i].stone || this.freed[i]) return 1;
      return this.holding === i ? Math.min(1, lift + dt / LIFT) : Math.max(0, lift - dt / DROP);
    });
    return this.holding !== null && before === null;
  }
  get targets() {
    return C.plates.filter((_, i) => this.lift[i] > 0.85 && !this.lit[i]);
  }
  light(plate) {
    const i = C.plates.indexOf(plate);
    this.lit[i] = this.freed[i] = true;
    // This one simply names two wrong stones, so those go out at once.
    const clue = this.clues[i];
    if (clue.kind === 'not') for (const gem of clue.gems) this.out[this.order.indexOf(gem)] = true;
  }
}
