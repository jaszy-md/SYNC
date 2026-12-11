import { overlaps } from '../../../core/physics/collision.js';
import { AGILITY, STRENGTH } from '../powers/ancientEnergy.js';
import { createShrinkState, setPlayerScale, updateShrink } from '../gate/forgottenGate.js';

// Hidden diamond maze behind the Forgotten Gate. Grid gameplay only; mazeView.js draws it.
export const TILE = 40;
export const ORIGIN_Y = 20;
const NARROW_EXT = 16; // '=': 24 px crawl gap, only for the shrunk Player 1 (22 px).
const BLOCK_EXT = 22; // '^': leaves 58 px for walking, 18 px above a boulder.
const WOBBLE_TIME = 0.35;
const PUSH_TIME = 0.28;
const GRAVITY = 1500;
const MAX_FALL = 620;

// Legend: # rock, . dirt, = narrow ceiling, ^ low ceiling, O boulder, D diamond,
// P portal, S shrink rune, R return rune, 1/2 player spawns.
export const MAZE_MAP = [
  '##############################',
  '##############################',
  '##############################',
  '##############################',
  '##############################',
  '##############################',
  '#            #####O#####     #',
  '#            ^####.#####  D  #',
  '#P     .           =====  .  #',
  '#P 12  .     O   S        . R#',
  '##############################',
  '##############################',
  '##############################',
  '##############################',
  '##############################',
  '##############################',
].map((row, r) =>
  // The pit for the heavy boulder sits right of its start, in the corridor floor.
  r === 10 ? row.slice(0, 14) + ' ' + row.slice(15) : row,
);

export const cellRect = (c, r) => ({ x: c * TILE, y: ORIGIN_Y + r * TILE, w: TILE, h: TILE });

function parse() {
  const tiles = [];
  const boulders = [];
  const markers = { spawn: [], portal: [], runes: [] };
  let diamond = null;
  MAZE_MAP.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      const tile = { '#': 'rock', '.': 'dirt', '=': 'narrow', '^': 'low' }[ch];
      tiles.push(tile ?? null);
      if (ch === 'O') boulders.push({ c, r });
      if (ch === 'D') diamond = { c, r };
      if (ch === 'P') markers.portal.push({ c, r });
      if (ch === 'S' || ch === 'R') markers.runes.push({ c, r, kind: ch });
      if (ch === '1' || ch === '2') markers.spawn[Number(ch) - 1] = { c, r };
    }),
  );
  return { tiles, boulders, diamond, markers };
}

const COLS = MAZE_MAP[0].length;
const ROWS = MAZE_MAP.length;
const LAYOUT = parse();

export const MAZE_PORTAL = (() => {
  const cells = LAYOUT.markers.portal;
  const top = Math.min(...cells.map(({ r }) => r));
  return { ...cellRect(cells[0].c, top), h: TILE * cells.length };
})();
export const MAZE_RUNES = LAYOUT.markers.runes.map(({ c, r, kind }) => ({
  kind,
  x: c * TILE + 7,
  y: ORIGIN_Y + (r + 1) * TILE - 36,
  w: 26,
  h: 36,
}));

function tileRect(kind, c, r) {
  const rect = cellRect(c, r);
  if (kind === 'narrow') rect.h += NARROW_EXT;
  if (kind === 'low') rect.h += BLOCK_EXT;
  return rect;
}

const feet = (p) => ({ x: p.x + p.w / 2, y: p.y + p.h });

function inReach(player, rect, reach = 26) {
  return (
    Math.abs(player.x + player.w / 2 - (rect.x + rect.w / 2)) <= rect.w / 2 + reach &&
    player.y + player.h >= rect.y &&
    player.y <= rect.y + rect.h
  );
}

export class DiamondMaze {
  constructor() {
    this.tiles = [...LAYOUT.tiles];
    this.boulders = LAYOUT.boulders.map(({ c, r }) => ({
      c,
      r,
      ...cellRect(c, r),
      state: 'rest',
      t: 0,
      vy: 0,
    }));
    const { c, r } = LAYOUT.diamond;
    this.diamond = { c, r, ...cellRect(c, r), state: 'rest', t: 0, vy: 0, carrier: null };
    this.size = createShrinkState();
    this.result = null;
    this.effects = [];
    this.crushed = null;
    this.rockSolids = [];
    this.tiles.forEach((kind, i) => {
      if (kind && kind !== 'dirt')
        this.rockSolids.push(tileRect(kind, i % COLS, Math.floor(i / COLS)));
    });
    this.narrows = this.tiles.flatMap((kind, i) =>
      kind === 'narrow' ? [{ ...cellRect(i % COLS, Math.floor(i / COLS) + 1), h: TILE }] : [],
    );
  }

  static spawn(id) {
    const { c, r } = LAYOUT.markers.spawn[id];
    return { x: c * TILE + 6, y: ORIGIN_Y + (r + 1) * TILE };
  }

  tile(c, r) {
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return 'rock';
    return this.tiles[r * COLS + c];
  }

  get solids() {
    const dirt = [];
    this.tiles.forEach((kind, i) => {
      if (kind === 'dirt') dirt.push(cellRect(i % COLS, Math.floor(i / COLS)));
    });
    return [
      ...this.rockSolids,
      ...dirt,
      ...this.boulders.map(({ x, y }) => ({ x, y, w: TILE, h: TILE })),
    ];
  }

  // A cell objects can move into: no tile, no ceiling reaching into it, no other object.
  cellFree(c, r, self, players = []) {
    if (this.tile(c, r)) return false;
    if (['narrow', 'low'].includes(this.tile(c, r - 1))) return false;
    if (this.boulders.some((b) => b !== self && b.c === c && (b.r === r || b.toR === r)))
      return false;
    const d = this.diamond;
    if (d !== self && d.carrier === null && d.c === c && d.r === r) return false;
    const rect = cellRect(c, r);
    return !players.some((player) => overlaps(player, rect));
  }

  dig(player, input) {
    const probe = { x: player.x, y: player.y, w: player.w, h: player.h };
    probe.x += (input.move || 0) * 4;
    if (player.vy < 0) probe.y -= 4;
    if (input.crouch && player.grounded) probe.y += 4;
    let dug = false;
    this.tiles.forEach((kind, i) => {
      if (kind !== 'dirt') return;
      const c = i % COLS,
        r = Math.floor(i / COLS);
      if (overlaps(probe, cellRect(c, r))) {
        this.tiles[i] = null;
        this.effects.push({ kind: 'dust', ...cellRect(c, r), at: this.time });
        dug = true;
      }
    });
    return dug;
  }

  tryPush(player, move, stage) {
    if (!move || !player.grounded) return;
    const feet = player.y + player.h;
    const boulder = this.boulders.find(
      (b) =>
        b.state === 'rest' &&
        !this.cellFree(b.c, b.r + 1, b) &&
        Math.abs(b.y + TILE - feet) < 2 &&
        (move > 0
          ? Math.abs(player.x + player.w - b.x) < 2
          : Math.abs(player.x - (b.x + TILE)) < 2),
    );
    if (!boulder) return;
    if (player.id !== STRENGTH) {
      stage.say(player.id, 'Dit rotsblok is te zwaar voor mij...', { cooldown: 5 });
      return;
    }
    const c = boulder.c + move;
    if (!this.cellFree(c, boulder.r, boulder, stage.players)) return;
    Object.assign(boulder, { state: 'push', t: 0, fromX: boulder.x, toC: c });
    stage.sounds.stone?.(PUSH_TIME);
  }

  interact(player, stage) {
    const rune = MAZE_RUNES.find((r) => inReach(player, r));
    if (!rune) return;
    if (player.id !== AGILITY) {
      stage.say(STRENGTH, 'Het symbool reageert niet op mijn kracht.', { cooldown: 5 });
      return;
    }
    if (this.size.phase !== 'normal') return;
    Object.assign(this.size, { phase: 'shrinking', t: 0, entered: false, outside: 0 });
    this.effects.push({ kind: 'shrink', ...feet(player), at: this.time });
    stage.sounds.magic?.();
  }

  frozen(id) {
    return id === AGILITY && ['shrinking', 'growing'].includes(this.size.phase);
  }

  hintTarget(player) {
    if (!player.grounded) return null;
    if (player.id === AGILITY && this.size.phase === 'normal')
      return MAZE_RUNES.find((r) => inReach(player, r)) ?? null;
    return null;
  }

  // Before player movement: interactions, digging and pushing.
  beforeMove(dt, stage, inputs) {
    this.time = stage.time;
    for (const player of stage.players) {
      const input = inputs[player.id] ?? {};
      if (this.frozen(player.id)) continue;
      if (input.interact) this.interact(player, stage);
      this.dig(player, input);
      this.tryPush(player, input.move, stage);
    }
  }

  // After player movement: objects, gravity, crush, pickup and the exit portal.
  afterMove(dt, stage) {
    const { players } = stage;
    for (const boulder of this.boulders) this.updateObject(boulder, dt, players, true, stage);
    const diamond = this.diamond;
    if (diamond.carrier === null) {
      this.updateObject(diamond, dt, players, false, stage);
      const taker = players.find((player) => overlaps(player, diamond));
      if (taker) {
        diamond.carrier = taker.id;
        stage.say(taker.id, 'Ik heb de diamant! Snel naar het portaal!');
        stage.sounds.magic?.();
      }
    } else {
      const carrier = players[diamond.carrier];
      if (overlaps(carrier, MAZE_PORTAL)) this.result = 'won';
    }
    const agile = players[AGILITY];
    if (agile)
      updateShrink(this.size, dt, agile, {
        tunnels: this.narrows,
        solids: this.solids,
        onGrow: () => {
          this.effects.push({ kind: 'grow', ...feet(agile), at: this.time });
          stage.sounds.magic?.();
        },
      });
    this.effects = this.effects.filter((effect) => this.time - effect.at < 1.2);
  }

  updateObject(object, dt, players, heavy, stage) {
    if (object.state === 'push') {
      object.t = Math.min(1, object.t + dt / PUSH_TIME);
      object.x = object.fromX + (object.toC - object.c) * TILE * object.t;
      if (object.t >= 1) {
        object.c = object.toC;
        object.x = object.c * TILE;
        // Pushed over an edge: drop almost at once instead of being pushed further.
        if (this.cellFree(object.c, object.r + 1, object))
          Object.assign(object, { state: 'wobble', t: WOBBLE_TIME * 0.7 });
        else Object.assign(object, { state: 'rest', t: 0 });
      }
      return;
    }
    if (object.state === 'rest') {
      if (this.cellFree(object.c, object.r + 1, object)) {
        object.state = 'wobble';
        object.t = heavy ? (object.t ?? 0) : WOBBLE_TIME;
      } else object.t = 0;
      return;
    }
    if (object.state === 'wobble') {
      if (!this.cellFree(object.c, object.r + 1, object)) {
        Object.assign(object, { state: 'rest', t: 0 });
        return;
      }
      object.t += dt;
      if (object.t >= WOBBLE_TIME)
        Object.assign(object, { state: 'fall', vy: 0, toR: object.r + 1 });
      return;
    }
    // Falling: cell by cell, crushing any player underneath.
    object.vy = Math.min(MAX_FALL, object.vy + GRAVITY * dt);
    object.y += object.vy * dt;
    const next = ORIGIN_Y + object.toR * TILE;
    if (object.y >= next) {
      object.r = object.toR;
      if (this.cellFree(object.c, object.r + 1, object)) object.toR = object.r + 1;
      else {
        object.y = next;
        Object.assign(object, { state: 'rest', t: 0, vy: 0, toR: undefined });
        if (heavy) stage.sounds.stone?.(0.25);
      }
    }
    if (heavy) {
      const hit = players.find((player) =>
        overlaps(player, { x: object.x + 4, y: object.y + 6, w: TILE - 8, h: TILE - 6 }),
      );
      if (hit && !this.result) {
        this.crushed = hit.id;
        this.result = 'dead';
      }
    }
  }

  resetSize(player) {
    Object.assign(this.size, createShrinkState());
    if (player) {
      setPlayerScale(player, 1);
      delete player.sizeScale;
    }
  }
}
