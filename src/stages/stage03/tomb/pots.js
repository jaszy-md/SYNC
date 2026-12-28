import { assetUrl } from '../../../core/assetUrl.js';
import { gameplayAudio } from '../../../core/audio.js';
import { gateSounds } from '../../../shared/gate/gateAudio.js';
import { rect } from '../foundationLayout.js';
import { CHAMBER as C, GALLERY as G, LEFT, POTS, RIGHT, TERRACE as T } from './tombLayout.js';

const FLOORS = { gallery: G.floor, chamber: C.floor, terrace: T.floor };
const JOKE = 'Oeh, ik hou van potjes schieten!';
const JOKE_EVERY = 9;
export const HINT_FILE = assetUrl('/assets/hints/level3-hint.json');
const EMPTY = { titel: 'Voor Level 3', hint: `Nog geen hint ingevuld (${HINT_FILE}).` };

// The text lives in a loose JSON file, so it can be changed without touching the code.
export async function loadHint(fetcher = globalThis.fetch) {
  try {
    const { titel, hint } = await (await fetcher(HINT_FILE)).json();
    return { titel: String(titel ?? EMPTY.titel), hint: String(hint || EMPTY.hint) };
  } catch {
    return EMPTY;
  }
}

// Every floor has one group of seven pots and a few loose ones. A broken group leaves the
// note with the hint, or, once that note was read, a cockroach.
export class Pots {
  all = Object.entries(POTS).flatMap(([area, { group, loose }]) =>
    [...group, ...loose].map(([x, size], i) => ({
      area,
      x,
      size,
      kind: i % 3,
      grouped: i < group.length,
      floor: FLOORS[area],
      brokenAt: null,
      ...rect(x - size * 0.36, FLOORS[area] - size, size * 0.72, size),
      middle: x,
    })),
  );
  broken = 0;
  note = null;
  open = false;
  openedAt = 0;
  read = false;
  roaches = [];
  hint = EMPTY;
  constructor() {
    if (typeof document !== 'undefined') void loadHint().then((hint) => (this.hint = hint));
  }
  // Pots that a shot can hit in this room.
  standing(area) {
    return this.all.filter((pot) => pot.area === area && pot.brokenAt === null);
  }
  break(pot, s, shooter) {
    pot.brokenAt = s.time;
    gameplayAudio.play('pot');
    if (this.broken++ % JOKE_EVERY === 0) s.say(shooter, JOKE);
    if (!pot.grouped || this.standing(pot.area).some((other) => other.grouped)) return;
    const group = this.all.filter((other) => other.area === pot.area && other.grouped);
    const x = group.reduce((sum, other) => sum + other.middle, 0) / group.length;
    if (this.read) {
      this.roaches.push({ x, y: pot.floor, at: s.time, dir: x < 1320 ? 1 : -1 });
      // The reader of the signs is afraid of these, see the skills screen.
      s.say(0, 'Iiih! Een kakkerlak!');
    } else {
      this.note = { area: pot.area, at: s.time, ...rect(x - 13, pot.floor - 25, 26, 25) };
      gateSounds.treasure();
    }
  }
  show(s) {
    this.open = this.read = true;
    this.openedAt = s.time;
    gateSounds.magic();
  }
  close(s) {
    if (s.time - this.openedAt > 0.3) this.open = false;
  }
  roachX(roach, time) {
    const t = Math.max(0, time - roach.at - 0.5);
    // Runs, stops to look around, and runs again.
    const run = Math.min(t, 0.7) + Math.max(0, t - 1.3);
    return Math.max(LEFT, Math.min(RIGHT, roach.x + roach.dir * run * 230));
  }
}
