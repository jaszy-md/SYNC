import { inReach } from '../stage02/gate/forgottenGate.js';
import { gateSounds } from '../stage02/gate/gateAudio.js';

export const GLYPH = Object.freeze({
  interaction: { x: 694, y: 2520, w: 42, h: 80 },
  frame: { x: 660, y: 2365, w: 132, h: 172 },
  board: { x: 672, y: 2400, cell: 36 },
  // Six legal moves from the solution: always solvable, without a lengthy scramble.
  initial: [0, 1, 2, 6, 3, 5, 4, 7, 8],
});
export const adjacent = (a, b) =>
  Math.abs((a % 3) - (b % 3)) + Math.abs(Math.floor(a / 3) - Math.floor(b / 3)) === 1;

export function glyphSolution(tiles) {
  const goal = '012345678',
    start = tiles.join('');
  if (start === goal) return [];
  const queue = [{ key: start, moves: [] }],
    seen = new Set([start]);
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i],
      blank = node.key.indexOf('8');
    for (let tile = 0; tile < 9; tile++) {
      if (!adjacent(tile, blank)) continue;
      const next = node.key.split('');
      [next[tile], next[blank]] = [next[blank], next[tile]];
      const key = next.join('');
      if (seen.has(key)) continue;
      const moves = [...node.moves, tile];
      if (key === goal) return moves;
      seen.add(key);
      queue.push({ key, moves });
    }
  }
  return [];
}

// Small world-space panel. Only the reader is occupied; their partner keeps playing.
export class EntranceGlyph {
  kind = 'entrance-glyph';
  owner = 0;
  tiles = [...GLYPH.initial];
  visible = false;
  solved = false;
  charge = 0;
  cursor = 7;
  repeat = 0;
  slide = null;
  solvedAge = 0;
  error = 0;
  get busy() {
    return this.visible;
  }
  canRead(s) {
    return s.powers.granted && s.powers.definitions[0].id === 'ancient-knowledge';
  }
  near(s) {
    const p = s.players[0];
    return p.grounded && !s.respawns[0]?.active && inReach(p, GLYPH.interaction, 22);
  }
  close() {
    this.visible = false;
    this.pending = null;
  }
  cancelPointer() {
    this.pending = null;
  }
  pointerMove() {}
  pointerPoint(canvas, event) {
    const r = canvas.getBoundingClientRect(),
      c = this.stage.presentationFrame().camera;
    return {
      x: ((event.clientX - r.left) * canvas.width) / r.width - 600 + c.x,
      y: ((event.clientY - r.top) * canvas.height) / r.height - 330 + c.y,
    };
  }
  pointerDown(p) {
    const { x, y, cell } = GLYPH.board;
    const col = Math.floor((p.x - x) / cell),
      row = Math.floor((p.y - y) / cell);
    if (col >= 0 && col < 3 && row >= 0 && row < 3) this.pending = row * 3 + col;
  }
  move(index) {
    if (!this.visible || this.charge <= 0 || this.solved || this.slide) return false;
    const blank = this.tiles.indexOf(8);
    if (!adjacent(index, blank)) {
      this.error = 0.25;
      return false;
    }
    const value = this.tiles[index];
    [this.tiles[index], this.tiles[blank]] = [this.tiles[blank], this.tiles[index]];
    this.slide = { from: index, to: blank, value, age: 0 };
    gateSounds.stone(0.08);
    return true;
  }
  update(dt, s, inputs, helperNear) {
    this.stage = s;
    this.repeat = Math.max(0, this.repeat - dt);
    this.error = Math.max(0, this.error - dt);
    if (this.solved) {
      this.solvedAge += dt;
      this.close();
      return;
    }
    this.charge = Math.max(0, this.charge - dt * (helperNear ? 0.42 : 1.4));
    // Edge-triggered interaction: holding a key does not operate the pump.
    if (helperNear && inputs[1]?.interact) this.charge = Math.min(1, this.charge + 0.48);
    if (this.slide && this.charge > 0 && this.canRead(s) && this.near(s)) {
      this.slide.age += dt;
      if (this.slide.age >= 0.18) {
        this.slide = null;
        if (this.tiles.every((v, i) => v === i)) {
          this.solved = true;
          this.close();
          gateSounds.magic();
          s.say(0, 'Het Oog van Horus klopt! Draai nu het kettingwiel.');
          return;
        }
      }
    }
    if (!this.canRead(s) || !this.near(s) || this.charge <= 0) {
      this.close();
      return;
    }
    const c = inputs[0]?.crafting;
    if (c?.method) this.method = c.method;
    if (this.visible && (c?.close || c?.cancel)) {
      this.close();
      return;
    }
    if (!this.visible) {
      if (inputs[0]?.interact && this.charge > 0.15) {
        this.visible = true;
        this.repeat = 0.2;
      }
      return;
    }
    if (c && this.repeat === 0) {
      let next = this.cursor;
      if (Math.abs(c.x) > 0.45)
        next = Math.floor(next / 3) * 3 + Math.max(0, Math.min(2, (next % 3) + Math.sign(c.x)));
      else if (Math.abs(c.y) > 0.45)
        next = Math.max(0, Math.min(2, Math.floor(next / 3) + Math.sign(c.y))) * 3 + (next % 3);
      if (next !== this.cursor) {
        this.cursor = next;
        this.repeat = 0.18;
      }
    }
    const index = this.pending ?? (c?.primary ? this.cursor : null);
    this.pending = null;
    if (index !== null) {
      this.cursor = index;
      this.move(index);
    }
  }
}
