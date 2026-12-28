import { inReach } from '../../shared/gate/forgottenGate.js';
import { gateSounds } from '../../shared/gate/gateAudio.js';
import { ENTRANCE_SYMBOLS } from './entranceSymbols.js';
import { ENTRANCE as E } from './foundationLayout.js';

export const GLYPH = Object.freeze({
  interaction: { x: E.gate.x + 6, y: 2520, w: E.gate.w - 12, h: 80 },
  frame: { x: 1090, y: 2320, w: 198, h: 262 },
  board: { x: 1108, y: 2382, cell: 54 },
  revealDuration: 1.1,
  // Six legal moves from the solution: always solvable, without a lengthy scramble.
  initial: [0, 1, 2, 6, 3, 5, 4, 7, 8],
});
export const adjacent = (a, b) =>
  Math.abs((a % 3) - (b % 3)) + Math.abs(Math.floor(a / 3) - Math.floor(b / 3)) === 1;
export const doorSymbolPoint = (index) => ({
  x: E.gate.x + (E.gate.w * (index + 0.5)) / 3,
  y: E.gate.y + 29,
});
export const choiceConfirmRect = () => ({
  x: E.gate.x + E.gate.w / 2 - 30,
  y: E.gate.y + 57,
  w: 60,
  h: 24,
});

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
  states = ENTRANCE_SYMBOLS.map(() => [...GLYPH.initial]);
  tiles = this.states[0];
  selected = 0;
  phase = 'choose';
  choiceCursor = 0;
  result = null;
  revealAge = 0;
  approaching = false;
  autoOpen = false;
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
  get engaged() {
    return this.autoOpen && !this.approaching && this.phase === 'slide' && !this.solved;
  }
  get revealed() {
    return this.revealAge >= GLYPH.revealDuration;
  }
  get powered() {
    return this.phase === 'slide' && this.charge > 0 && !this.solved;
  }
  atPanel(s) {
    const p = s.players[0];
    return p.grounded && !s.respawns[0]?.active && inReach(p, GLYPH.frame, 35);
  }
  atDoor(s) {
    const p = s.players[0];
    return p.grounded && !s.respawns[0]?.active && inReach(p, GLYPH.interaction, 22);
  }
  canRead(s) {
    return s.powers.granted && s.powers.definitions[0].id === 'ancient-knowledge';
  }
  near(s) {
    return this.atDoor(s) || (this.phase === 'slide' && this.atPanel(s));
  }
  close(manual = true) {
    this.visible = false;
    this.pending = null;
    this.pendingChoice = null;
    this.pendingConfirm = false;
    if (manual) {
      this.approaching = false;
      this.autoOpen = false;
    }
  }
  cancelPointer() {
    this.pending = null;
    this.pendingChoice = null;
    this.pendingConfirm = false;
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
    const door = E.gate;
    if (
      !this.solved &&
      !this.slide &&
      p.x >= door.x &&
      p.x <= door.x + door.w &&
      p.y >= door.y + 10 &&
      p.y < door.y + 48
    ) {
      this.phase = 'choose';
      this.approaching = false;
      this.autoOpen = false;
      this.visible = true;
      this.revealAge = 0;
      this.pendingChoice = Math.max(0, Math.min(2, Math.floor((p.x - door.x) / (door.w / 3))));
      return;
    }
    const confirm = choiceConfirmRect(this.choiceCursor);
    if (this.phase === 'choose') {
      if (
        p.x >= confirm.x &&
        p.x <= confirm.x + confirm.w &&
        p.y >= confirm.y &&
        p.y <= confirm.y + confirm.h
      )
        this.pendingConfirm = true;
      return;
    }
    if (this.approaching) return;
    const { x, y, cell } = GLYPH.board;
    const col = Math.floor((p.x - x) / cell),
      row = Math.floor((p.y - y) / cell);
    if (col >= 0 && col < 3 && row >= 0 && row < 3) {
      if (this.charge > 0.15) this.visible = true;
      this.pending = row * 3 + col;
    }
  }
  move(index) {
    if (
      !this.visible ||
      this.phase !== 'slide' ||
      this.revealAge < GLYPH.revealDuration ||
      this.charge <= 0 ||
      !this.stage ||
      !this.canRead(this.stage) ||
      !this.atPanel(this.stage) ||
      this.solved ||
      this.slide
    )
      return false;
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
  select(index) {
    if (!this.visible || this.slide || index < 0 || index > 2) return false;
    this.selected = index;
    this.choiceCursor = index;
    this.tiles = this.states[index];
    this.phase = 'slide';
    this.approaching = true;
    this.autoOpen = true;
    this.visible = false;
    this.revealAge = 0;
    this.cursor = 7;
    this.repeat = 0.2;
    this.pending = null;
    gateSounds.stone(GLYPH.revealDuration);
    return true;
  }
  resetSelection() {
    this.states[this.selected] = [...GLYPH.initial];
    this.tiles = this.states[this.selected];
    this.phase = 'choose';
    this.revealAge = 0;
    this.result = null;
    this.slide = null;
    this.charge = 0;
    this.close();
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
    const reader = s.players[0];
    if (this.approaching && reader.grounded && Math.abs(reader.x - (GLYPH.frame.x + 15)) <= 2)
      this.approaching = false;
    if (
      this.autoOpen &&
      !this.approaching &&
      this.phase === 'slide' &&
      this.atPanel(s) &&
      this.charge > 0
    )
      this.visible = true;
    if (this.phase === 'slide')
      this.revealAge = Math.min(GLYPH.revealDuration, this.revealAge + dt);
    if (this.slide && this.charge > 0 && this.canRead(s) && this.atPanel(s)) {
      this.slide.age += dt;
      if (this.slide.age >= 0.18) {
        this.slide = null;
        if (this.tiles.every((v, i) => v === i)) {
          this.result = ENTRANCE_SYMBOLS[this.selected].id;
          this.solved = this.result === 'hare';
          this.close();
          gateSounds.magic();
          if (this.solved) s.say(0, 'De haas opent het zegel! Draai nu het kettingwiel.');
          return;
        }
      }
    }
    if (this.approaching) return;
    // Back at the door the reader may always change the choice, also without the lever.
    if (
      this.phase === 'slide' &&
      inputs[0]?.interact &&
      this.canRead(s) &&
      this.atDoor(s) &&
      !this.atPanel(s)
    ) {
      this.phase = 'choose';
      this.autoOpen = false;
      this.visible = true;
      this.revealAge = 0;
      this.repeat = 0.2;
      return;
    }
    const inPosition = this.phase === 'slide' ? this.atPanel(s) : this.near(s);
    if (!this.canRead(s) || !inPosition || (this.phase === 'slide' && this.charge <= 0)) {
      this.close(false);
      return;
    }
    const c = inputs[0]?.crafting;
    if (c?.method) this.method = c.method;
    if (this.visible && c?.cancel && this.phase === 'slide' && !this.slide) {
      this.phase = 'choose';
      this.approaching = false;
      this.autoOpen = false;
      this.pending = null;
      return;
    }
    if (this.visible && (c?.close || c?.cancel)) {
      this.close();
      return;
    }
    if (!this.visible) {
      if (inputs[0]?.interact && (this.phase === 'choose' || this.charge > 0.15)) {
        this.visible = true;
        this.repeat = 0.2;
      }
      return;
    }
    if (this.pendingChoice !== undefined && this.pendingChoice !== null) {
      const choice = this.pendingChoice;
      this.pendingChoice = null;
      this.choiceCursor = choice;
      return;
    }
    if (this.phase === 'choose') {
      const direction = Math.abs(c?.y ?? 0) > 0.45 ? c.y : (c?.x ?? 0);
      if (c && this.repeat === 0 && Math.abs(direction) > 0.45) {
        this.choiceCursor = Math.max(0, Math.min(2, this.choiceCursor + Math.sign(direction)));
        this.repeat = 0.18;
      }
      if (c?.primary || this.pendingConfirm) {
        this.pendingConfirm = false;
        this.select(this.choiceCursor);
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
