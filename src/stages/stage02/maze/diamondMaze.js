import { overlaps } from '../../../core/physics/collision.js';
import { AGILITY, STRENGTH } from '../../../shared/powers/ancientEnergy.js';
import {
  createShrinkState,
  setPlayerScale,
  updateShrink,
} from '../../../shared/gate/forgottenGate.js';

// Hidden diamond maze behind the Forgotten Gate. Grid gameplay only; mazeView.js draws it.
export const TILE = 40;
export const ORIGIN_Y = 20;
const NARROW_EXT = 16; // '=': 24 px crawl gap, only for the shrunk Player 1 (22 px).
const BLOCK_EXT = 22; // '^': leaves 58 px for walking, 18 px above a boulder.
const WOBBLE_TIME = 0.35;
const PUSH_TIME = 0.28;
const GRAVITY = 1500;
const MAX_FALL = 620;
const ENEMY_SPEED = 52;
const ENEMY_SIZE = { w: 30, h: 22 };
const TRAPPED_TIME = 3; // only after the team has been provably stuck for a while
export const SAND_STEP = 0.06; // seconds per sand cell of falling
const HIT_COOLDOWN = 1.2; // seconds of red flicker after a beetle bite
const STOMP_BOUNCE = 420;
const CHECK_INTERVAL = 0.25;

// Legend: # rock, . dirt, $ dirt with a buried coin, : sand (falls and pours), c loose coin,
// K key (appears once every coin is collected),
// = narrow ceiling, ^ low ceiling, O boulder, D diamond, E jungle beetle, S shrink
// rune, X locked grate in the floor (the exit), 1/2 player spawns (players teleport in there).
// Route: dig down from the top, Player 2 pushes the boulder in the middle corridor into its
// hole, Player 1 shrinks and crawls east for the coin in the far room. Releasing the sand above
// the corridor fills the pit to the west, where the last coin waits. With every coin collected
// the key appears at the top of the dirt shaft; below it the key opens the grate in the floor of
// the exit chamber and both players fall through. The diamond sits under a sand column with a
// boulder on top: grab it and get out before the sand and the boulder come down.
export const MAZE_MAP = [
  '##############################',
  '#####:::::###   ##############',
  '#####:::::#    c..############',
  '#####:::::#12 E ..############',
  '######:::#######.###########O#',
  '#######.########$##   ### c :#',
  '## c    ..  c    ..    ==   :#',
  '##K     ..    O  .$ E S  S  D#',
  '##.#   #### ##################',
  '##.#  ##### ##################',
  '##.###########################',
  '##.###########################',
  '##.#    ######################',
  '#       ######################',
  '#     E ######################',
  '####XX########################',
];

export const cellRect = (c, r) => ({ x: c * TILE, y: ORIGIN_Y + r * TILE, w: TILE, h: TILE });

function parse() {
  const tiles = [];
  const boulders = [];
  const markers = { spawn: [], exit: [], runes: [], enemies: [], coins: [], buried: [] };
  const items = {};
  MAZE_MAP.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      const tile = { '#': 'rock', '.': 'dirt', $: 'dirt', ':': 'sand', '=': 'narrow' }[ch];
      tiles.push(tile ?? (ch === '^' ? 'low' : ch === 'X' ? 'grate' : null));
      if (ch === 'O') boulders.push({ c, r });
      if (ch === 'D') items.diamond = { c, r };
      if (ch === 'K') items.key = { c, r };
      if (ch === 'E') markers.enemies.push({ c, r });
      if (ch === 'X') markers.exit.push({ c, r });
      if (ch === 'c') markers.coins.push({ c, r });
      if (ch === '$') markers.buried.push(r * row.length + c);
      if (ch === 'S') markers.runes.push({ c, r, kind: ch });
      if (ch === '1' || ch === '2') markers.spawn[Number(ch) - 1] = { c, r };
    }),
  );
  return { tiles, boulders, items, markers };
}

const COLS = MAZE_MAP[0].length;
const ROWS = MAZE_MAP.length;
const LAYOUT = parse();

// The exit: a locked grate in the floor. Opened with the key, players drop through it.
export const MAZE_EXIT = (() => {
  const cells = LAYOUT.markers.exit;
  const left = Math.min(...cells.map(({ c }) => c));
  return { ...cellRect(left, cells[0].r), w: TILE * cells.length };
})();
const MAZE_BOTTOM = ORIGIN_Y + MAZE_MAP.length * TILE;
const DIGGABLE = new Set(['dirt', 'sand']);
const item = ({ c, r }) => ({ c, r, ...cellRect(c, r), state: 'rest', t: 0, vy: 0, carrier: null });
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

// One sand step over a tile grid: straight down if free, otherwise pour off the pile to one
// side (alternating). Bottom-up so a column falls together. Returns whether anything moved.
export function stepSand(tiles, blocked, flip, moves = []) {
  let moved = false;
  for (let r = ROWS - 2; r >= 0; r--)
    for (let k = 0; k < COLS; k++) {
      const c = flip ? COLS - 1 - k : k;
      if (tiles[r * COLS + c] !== 'sand') continue;
      const open = (cc, rr) =>
        cc >= 0 && cc < COLS && rr < ROWS && !tiles[rr * COLS + cc] && !blocked(cc, rr);
      let to = null;
      if (open(c, r + 1)) to = [c, r + 1];
      else
        for (const d of flip ? [1, -1] : [-1, 1])
          if (!to && open(c + d, r) && open(c + d, r + 1)) to = [c + d, r + 1];
      if (!to) continue;
      tiles[r * COLS + c] = null;
      tiles[to[1] * COLS + to[0]] = 'sand';
      moves.push({ c: to[0], r: to[1], fromC: c });
      moved = true;
    }
  return moved;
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
    this.diamond = item(LAYOUT.items.diamond);
    this.key = { ...item(LAYOUT.items.key), used: false, hidden: true };
    this.locked = true;
    this.unlockedAt = null;
    this.sandClock = 0;
    this.sandAnim = new Map(); // cell -> where it slid from, for smooth drawing
    this.enemies = LAYOUT.markers.enemies.map(({ c, r }, i) => ({
      x: c * TILE + (TILE - ENEMY_SIZE.w) / 2,
      y: ORIGIN_Y + (r + 1) * TILE - ENEMY_SIZE.h,
      ...ENEMY_SIZE,
      dir: i % 2 ? -1 : 1,
      vy: 0,
      alive: true,
    }));
    this.trappedFor = 0;
    // Coins along the route, buried in dirt or loose in the caves; all of them reveal the key.
    // None can be buried: loose coins hang above boulder paths and sand never covers dirt.
    this.buriedCoins = new Set(LAYOUT.markers.buried);
    this.coins = LAYOUT.markers.coins.map(({ c, r }) => ({ ...cellRect(c, r), taken: false }));
    this.coinsTotal = this.buriedCoins.size + this.coins.length;
    this.coinsFound = 0;
    this.streak = { count: 0, at: -Infinity };
    this.shakeUntil = 0;
    this.giveUp = 0;
    this.exited = new Set();
    this.diamondOut = false;
    this.nextCheck = 0;
    this.size = createShrinkState();
    this.result = null;
    this.effects = [];
    this.crushed = null;
    this.rockSolids = [];
    this.tiles.forEach((kind, i) => {
      if (kind && !DIGGABLE.has(kind) && kind !== 'grate')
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
      if (DIGGABLE.has(kind) || kind === 'grate')
        dirt.push(cellRect(i % COLS, Math.floor(i / COLS)));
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
    for (const thing of [this.diamond, this.key])
      if (
        thing !== self &&
        thing.carrier === null &&
        !thing.used &&
        !thing.hidden &&
        thing.c === c &&
        thing.r === r
      )
        return false;
    const rect = cellRect(c, r);
    return !players.some((player) => overlaps(player, rect));
  }

  dig(player, input, stage) {
    const probe = { x: player.x, y: player.y, w: player.w, h: player.h };
    probe.x += (input.move || 0) * 4;
    if (player.vy < 0) probe.y -= 4;
    if (input.crouch && player.grounded) probe.y += 4;
    // Sand can be dug sideways or downwards, but not by jumping into it from below: it pours
    // down onto the player instead of vanishing.
    const level = { ...probe, y: Math.max(probe.y, player.y) };
    let dug = false;
    this.tiles.forEach((kind, i) => {
      if (!DIGGABLE.has(kind)) return;
      const c = i % COLS,
        r = Math.floor(i / COLS);
      const cell = cellRect(c, r);
      if (kind === 'sand' && !overlaps(level, cell)) return;
      if (overlaps(probe, cell)) {
        this.tiles[i] = null;
        this.effects.push({ kind: 'dust', ...cellRect(c, r), at: this.time });
        dug = true;
        if (this.buriedCoins.delete(i)) this.collectCoin(cellRect(c, r), stage);
        else stage?.sounds.dig?.();
      }
    });
    return dug;
  }

  collectCoin(rect, stage) {
    this.coinsFound++;
    this.streak.count = this.time - this.streak.at < 3 ? this.streak.count + 1 : 0;
    this.streak.at = this.time;
    this.effects.push({ kind: 'coin', x: rect.x, y: rect.y, at: this.time });
    stage?.sounds.glimmer?.(this.streak.count);
    if (this.coinsFound === this.coinsTotal && this.key.hidden) {
      this.key.hidden = false;
      this.effects.push({ kind: 'treasure', x: this.key.x, y: this.key.y, at: this.time });
      this.shakeUntil = this.time + 0.25;
      stage?.sounds.treasure?.();
    }
  }

  // Sand falls straight down, or pours sideways off a pile, one cell per SAND_STEP.
  updateSand(dt, players) {
    this.sandClock += dt;
    let moved = false;
    while (this.sandClock >= SAND_STEP) {
      this.sandClock -= SAND_STEP;
      this.sandFlip = !this.sandFlip;
      const moves = [];
      moved =
        stepSand(this.tiles, (c, r) => !this.cellFree(c, r, null, players), this.sandFlip, moves) ||
        moved;
      // Pouring grains, so the flow reads from below instead of a hole appearing on top.
      for (const { c, r, fromC } of moves) {
        this.sandAnim.set(r * COLS + c, { dc: fromC - c, at: this.time });
        if ((c + r) % 2) this.effects.push({ kind: 'grains', ...cellRect(c, r), at: this.time });
      }
    }
    return moved;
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
      stage.say(player.id, 'Oei, te zwaar voor mij.', { cooldown: 5 });
      return;
    }
    const c = boulder.c + move;
    if (!this.cellFree(c, boulder.r, boulder, stage.players)) return;
    Object.assign(boulder, { state: 'push', t: 0, fromX: boulder.x, toC: c });
    stage.sounds.stone?.(PUSH_TIME);
  }

  // The key carrier standing on the grate opens the lock with the interact button.
  atLock(player) {
    return (
      this.locked &&
      this.key.carrier === player.id &&
      player.grounded &&
      overlaps(player, { ...MAZE_EXIT, y: MAZE_EXIT.y - 6, h: 12 })
    );
  }

  interact(player, stage) {
    if (this.atLock(player)) {
      this.unlock(stage);
      return;
    }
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
    if (this.exited.has(id)) return true;
    return id === AGILITY && ['shrinking', 'growing'].includes(this.size.phase);
  }

  hintTarget(player) {
    if (!player.grounded) return null;
    if (this.atLock(player)) return MAZE_EXIT;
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
      this.dig(player, input, stage);
      this.tryPush(player, input.move, stage);
    }
  }

  // After player movement: sand, objects, gravity, crush, pickups, the lock and the exit.
  afterMove(dt, stage) {
    const { players } = stage;
    const inside = players.filter((player) => !this.exited.has(player.id));
    this.updateSand(dt, inside);
    for (const boulder of this.boulders) this.updateObject(boulder, dt, inside, true, stage);
    const { diamond, key } = this;
    if (diamond.carrier === null) {
      this.updateObject(diamond, dt, inside, false, stage);
      const taker = inside.find((player) => overlaps(player, diamond));
      if (taker) {
        diamond.carrier = taker.id;
        this.effects.push({ kind: 'treasure', x: diamond.x, y: diamond.y, at: this.time });
        this.shakeUntil = this.time + 0.2;
        stage.sounds.treasure?.();
      }
    }
    if (key.carrier === null && !key.used && !key.hidden) {
      this.updateObject(key, dt, inside, false, stage);
      const taker = inside.find((player) => overlaps(player, key));
      if (taker) {
        key.carrier = taker.id;
        this.effects.push({ kind: 'coin', x: key.x, y: key.y, at: this.time });
        stage.sounds.magic?.();
      }
    }
    for (const coin of this.coins) {
      if (coin.taken || !inside.some((player) => overlaps(player, coin))) continue;
      coin.taken = true;
      this.collectCoin(coin, stage);
    }
    // The key opens the grate as soon as its carrier stands on it.
    // Through the open grate players fall out of the bottom of the maze.
    for (const player of inside) {
      if (player.y < MAZE_BOTTOM + 8) continue;
      this.exited.add(player.id);
      if (diamond.carrier === player.id) this.diamondOut = true;
      if (player.id === AGILITY) this.resetSize(player);
    }
    if (this.exited.size === players.length) this.result = this.diamondOut ? 'won' : 'left';
    this.updateEnemies(dt, stage);
    this.updateTrapped(dt, stage);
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

  unlock(stage) {
    this.locked = false;
    this.unlockedAt = this.time;
    this.key.used = true;
    this.key.carrier = null;
    for (const { c, r } of LAYOUT.markers.exit) this.tiles[r * COLS + c] = null;
    this.effects.push({
      kind: 'treasure',
      x: MAZE_EXIT.x + TILE / 2,
      y: MAZE_EXIT.y,
      at: this.time,
    });
    this.shakeUntil = this.time + 0.3;
    stage.sounds.stone?.(0.6);
    stage.sounds.magic?.();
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
        if (heavy) {
          stage.sounds.stone?.(0.25);
          this.shakeUntil = this.time + 0.25;
          this.effects.push({ kind: 'dust', ...cellRect(object.c, object.r), at: this.time });
        }
      }
    }
    if (heavy) {
      const hit = players.find((player) =>
        overlaps(player, { x: object.x + 4, y: object.y + 6, w: TILE - 8, h: TILE - 6 }),
      );
      if (hit && !this.result) {
        // A boulder never kills outright: one health pip, then it rests on the cell above the
        // player's head so nobody ends up stuck inside it. Walk away and it falls again.
        this.hurt(hit, stage);
        const headRow = Math.floor((hit.y - ORIGIN_Y) / TILE);
        object.r = Math.min(object.r, headRow - 1);
        Object.assign(object, {
          y: ORIGIN_Y + object.r * TILE,
          state: 'rest',
          t: 0,
          vy: 0,
          toR: undefined,
        });
        return;
      }
      for (const enemy of this.enemies)
        if (
          enemy.alive &&
          overlaps(enemy, { x: object.x + 4, y: object.y, w: TILE - 8, h: TILE })
        ) {
          enemy.alive = false;
          this.effects.push({
            kind: 'dust',
            ...cellRect(Math.floor((enemy.x + 15) / TILE), Math.floor((enemy.y - ORIGIN_Y) / TILE)),
            at: this.time,
          });
        }
    }
  }

  // Every maze hazard costs one health pip with a short red flicker; the last pip ends the run
  // for both players.
  hurt(player, stage) {
    const health = stage.health[player.id];
    if (health.invulnerable > 0 || this.result) return;
    health.value = Math.max(0, health.value - 1);
    health.invulnerable = HIT_COOLDOWN;
    player.vy = -260;
    player.grounded = false;
    if (health.value === 0) {
      this.crushed = player.id;
      this.result = 'dead';
    } else stage.say(player.id, 'Au!');
  }

  // Grid helpers shared by enemies and the solvability check.
  blocks(c, r, passable = new Set()) {
    const kind = this.tile(c, r);
    if (kind && !DIGGABLE.has(kind)) return true;
    return this.boulders.some((b) => b.c === c && b.r === r && !passable.has(b));
  }

  supports(c, r) {
    return Boolean(this.tile(c, r)) || this.boulders.some((b) => b.c === c && b.r === r);
  }

  // Jungle beetles walk along their floor, turn at walls, holes, boulders and crawlways.
  updateEnemies(dt, stage) {
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const c = Math.floor((enemy.x + enemy.w / 2) / TILE);
      const r = Math.floor((enemy.y + enemy.h - 1 - ORIGIN_Y) / TILE);
      if (!this.supports(c, r + 1)) {
        enemy.vy = Math.min(MAX_FALL, enemy.vy + GRAVITY * dt);
        enemy.y += enemy.vy * dt;
        const below = Math.floor((enemy.y + enemy.h - 1 - ORIGIN_Y) / TILE);
        if (this.supports(c, below + 1))
          enemy.y = Math.min(enemy.y, ORIGIN_Y + (below + 1) * TILE - enemy.h);
      } else {
        enemy.vy = 0;
        const nextX = enemy.x + enemy.dir * ENEMY_SPEED * dt;
        const front = Math.floor((enemy.dir > 0 ? nextX + enemy.w : nextX) / TILE);
        const moving = this.boulders.some(
          (b) =>
            b.state !== 'rest' &&
            overlaps({ ...enemy, x: nextX }, { x: b.x, y: b.y, w: TILE, h: TILE }),
        );
        if (
          moving ||
          this.tile(front, r) ||
          this.blocks(front, r) ||
          this.tile(front, r - 1) === 'narrow' ||
          !this.supports(front, r + 1)
        )
          enemy.dir *= -1;
        else enemy.x = nextX;
      }
      const body = { x: enemy.x + 4, y: enemy.y + 4, w: enemy.w - 8, h: enemy.h - 4 };
      for (const player of stage.players) {
        if (!enemy.alive || this.result || !overlaps(body, player)) continue;
        // Landing on top of a beetle knocks it out; any other touch costs one health pip.
        if (player.vy > 0 && player.y + player.h - player.vy * dt <= enemy.y + 10) {
          enemy.alive = false;
          this.effects.push({ kind: 'pop', x: enemy.x, y: enemy.y, at: this.time });
          player.vy = -STOMP_BOUNCE;
          player.grounded = false;
          this.effects.push({
            kind: 'dust',
            x: enemy.x,
            y: enemy.y,
            w: enemy.w,
            h: enemy.h,
            at: this.time,
          });
          stage.sounds.stone?.();
          continue;
        }
        this.hurt(player, stage);
      }
    }
  }

  // Every cell under the player's feet: standing on an edge counts for both columns.
  cellsOf(player) {
    const r = Math.floor((player.y + player.h - 1 - ORIGIN_Y) / TILE);
    const left = Math.floor((player.x + 2) / TILE),
      right = Math.floor((player.x + player.w - 3) / TILE);
    return left === right
      ? [{ c: left, r }]
      : [
          { c: left, r },
          { c: right, r },
        ];
  }

  cellOf(player) {
    return {
      c: Math.floor((player.x + player.w / 2) / TILE),
      r: Math.floor((player.y + player.h - 1 - ORIGIN_Y) / TILE),
    };
  }

  // Cells a player can stand in (two cells tall, or one under a crawl ceiling for Player 1).
  // `steps` are cells a pushable boulder can still be slid onto, so they may become a step.
  reach(start, canCrawl, passable, steps = new Set()) {
    const key = (c, r) => r * COLS + c;
    const free = (c, r) => !this.blocks(c, r, passable);
    const support = (c, r) => steps.has(key(c, r)) || this.supports(c, r);
    const fits = (c, r) =>
      free(c, r) && (free(c, r - 1) || (canCrawl && this.tile(c, r - 1) === 'narrow'));
    const settle = (c, r) => {
      while (r < ROWS - 1 && !support(c, r + 1)) r++;
      return r;
    };
    const seen = new Set();
    const queue = [];
    const visit = (c, r) => {
      if (c < 0 || c >= COLS || r < 1 || r >= ROWS || !fits(c, r)) return;
      r = settle(c, r);
      if (seen.has(key(c, r))) return;
      seen.add(key(c, r));
      queue.push([c, r]);
    };
    for (const cell of [start].flat()) visit(cell.c, cell.r);
    while (queue.length) {
      const [c, r] = queue.shift();
      for (const d of [-1, 1]) {
        visit(c + d, r);
        // One-cell step up with room to jump.
        if (support(c + d, r) && free(c, r - 2) && free(c, r - 1))
          if (fits(c + d, r - 1)) visit(c + d, r - 1);
        // Jumping over a hole: one cell even under a low ceiling, two with headroom.
        if (free(c + d, r) && free(c + d, r - 1)) {
          if (support(c + 2 * d, r + 1) && fits(c + 2 * d, r)) visit(c + 2 * d, r);
          const high = free(c, r - 2) && free(c + d, r - 2) && free(c + 2 * d, r - 2);
          if (high && free(c + 2 * d, r) && free(c + 2 * d, r - 1))
            if (support(c + 3 * d, r + 1) && fits(c + 3 * d, r)) visit(c + 3 * d, r);
        }
      }
      if (DIGGABLE.has(this.tile(c, r + 1))) visit(c, r + 1);
    }
    return seen;
  }

  // Where the sand would end up if every dirt plug holding it were dug away: those cells may
  // become floor, so the escape check counts them as possible support.
  predictSand() {
    const tiles = [...this.tiles];
    for (let pass = 0; pass < ROWS; pass++)
      tiles.forEach((kind, i) => {
        if (kind === 'sand' && tiles[i + COLS] === 'dirt') tiles[i + COLS] = null;
      });
    const blocked = (c, r) =>
      this.boulders.some((b) => b.c === c && b.r === r) ||
      [this.diamond, this.key].some(
        (t) => t.carrier === null && !t.used && !t.hidden && t.c === c && t.r === r,
      );
    for (let i = 0; i < 200 && stepSand(tiles, blocked, i % 2 === 0); i++);
    return tiles.flatMap((kind, i) => (kind === 'sand' && this.tiles[i] !== 'sand' ? [i] : []));
  }

  // Can everyone still inside get out? Needs the grate (open, or the key can reach it) and a
  // way down to it for each player. Boulders Player 2 can push count as movable: out of the
  // way, or slid along their floor as a step. Fresh sand counts as possible floor.
  canEscape(players) {
    const p2 = players[STRENGTH];
    const passable = new Set();
    const steps = new Set(this.predictSand());
    const key = (c, r) => r * COLS + c;
    const inside = players.filter((player) => !this.exited.has(player.id));
    for (let pass = 0; pass < 4; pass++) {
      const before = passable.size;
      const r2 = this.exited.has(STRENGTH)
        ? new Set()
        : this.reach(this.cellsOf(p2), false, passable, steps);
      for (const b of this.boulders) {
        if (passable.has(b) || b.state !== 'rest') continue;
        for (const d of [-1, 1]) {
          if (!r2.has(key(b.c - d, b.r)) || !this.cellFree(b.c + d, b.r, b)) continue;
          passable.add(b);
          let c = b.c;
          while (this.cellFree(c + d, b.r, b) && this.supports(c + d, b.r + 1)) {
            c += d;
            steps.add(key(c, b.r));
          }
        }
      }
      if (passable.size === before) break;
    }
    const targets = LAYOUT.markers.exit.flatMap(({ c, r }) => [key(c, r - 1), key(c, r)]);
    const reachFrom = (start, id) => this.reach(start, id === AGILITY, passable, steps);
    const escapes = (set) => targets.some((t) => set.has(t));
    const reaches = new Map(inside.map((p) => [p.id, reachFrom(this.cellsOf(p), p.id)]));
    if (!inside.every((p) => escapes(reaches.get(p.id)))) return false;
    if (!this.locked) return true;
    // Every coin still out there must be within someone's reach before the key shows up.
    const near = (c, r) =>
      [0, -1, 1].some((dc) =>
        [0, 1, 2].some((dr) => [...reaches.values()].some((set) => set.has(key(c + dc, r + dr)))),
      );
    const missing = [
      ...this.coins
        .filter((coin) => !coin.taken)
        .map(({ x, y }) => this.cellOf({ x, y, w: TILE, h: TILE })),
      ...[...this.buriedCoins].map((i) => ({ c: i % COLS, r: Math.floor(i / COLS) })),
    ];
    if (!missing.every(({ c, r }) => near(c, r))) return false;
    const k = this.key;
    if (k.carrier !== null) return !this.exited.has(k.carrier);
    return inside.some(
      (p) => reaches.get(p.id).has(key(k.c, k.r)) && escapes(reachFrom({ c: k.c, r: k.r }, p.id)),
    );
  }

  updateTrapped(dt, stage) {
    if (this.result) return;
    const settled =
      this.boulders.every((b) => b.state === 'rest') &&
      stage.players.every((p) => p.grounded || this.exited.has(p.id)) &&
      this.size.phase !== 'shrinking' &&
      this.size.phase !== 'growing';
    if (!settled) return;
    if (this.time >= this.nextCheck) {
      this.nextCheck = this.time + CHECK_INTERVAL;
      this.stuck = !this.canEscape(stage.players);
    }
    this.trappedFor = this.stuck ? this.trappedFor + dt : 0;
    if (this.trappedFor >= TRAPPED_TIME) this.result = 'trapped';
  }

  resetSize(player) {
    Object.assign(this.size, createShrinkState());
    if (player) {
      setPlayerScale(player, 1);
      delete player.sizeScale;
    }
  }
}
