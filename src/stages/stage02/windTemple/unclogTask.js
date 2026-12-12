import { AGILITY, STRENGTH } from '../powers/ancientEnergy.js';

// Co-op window "Afzuigschacht": a zoomed-in view down the clogged facility shaft.
// Strength works the rope (hold up / down) and lowers the shrunk Agility into the pipe;
// Agility picks the right tool (left / right) and holds interact to clear each clog.
// A clog only gives way while the rope is held still in its work zone.
export const TOOLS = ['zaag', 'schep', 'sleutel'];
export const UNCLOG = {
  depth: 1000,
  clogs: [
    { depth: 300, kind: 'roots', tool: 'zaag' },
    { depth: 610, kind: 'mud', tool: 'schep' },
    { depth: 900, kind: 'flap', tool: 'sleutel' },
  ],
  ropeSpeed: 150,
  zone: 16,
  work: 0.7,
  steady: 0.12,
  closeHold: 1,
};

export class UnclogTask {
  constructor() {
    this.visible = false;
    this.done = false;
    this.age = 0;
    this.rope = 0;
    this.ropeMove = 0;
    this.still = 0;
    this.tool = 0;
    this.lastMove = 0;
    this.using = false;
    this.wrongAt = -Infinity;
    this.clogs = UNCLOG.clogs.map((clog) => ({ ...clog, progress: 0, cleared: false }));
    this.closing = 0;
    this.debris = [];
  }

  get busy() {
    return this.visible;
  }

  get allCleared() {
    return this.clogs.every((clog) => clog.cleared);
  }

  // The first clog that is still there blocks the way down.
  get blocker() {
    return this.clogs.find((clog) => !clog.cleared) ?? null;
  }

  get inZone() {
    const { blocker } = this;
    return !!blocker && Math.abs(blocker.depth - this.rope) <= UNCLOG.zone;
  }

  open() {
    if (this.done || this.visible) return false;
    this.visible = true;
    this.age = 0;
    this.closing = 0;
    return true;
  }

  // Returns 'done' once the shaft is clear and Strength has hauled Agility back up.
  update(dt, inputs, stage) {
    if (!this.visible) return null;
    this.age += dt;
    const agile = inputs[AGILITY] ?? {};
    const strong = inputs[STRENGTH] ?? {};
    // Agility holds down to climb out and close the window; progress stays.
    this.closing = agile.crouch ? this.closing + dt : 0;
    if (this.closing >= UNCLOG.closeHold) {
      this.visible = false;
      return 'closed';
    }
    // Strength: the rope.
    const direction = (strong.crouch ? 1 : 0) - (strong.up ? 1 : 0);
    const floor = this.blocker ? this.blocker.depth + UNCLOG.zone : UNCLOG.depth;
    const before = this.rope;
    this.rope = Math.max(0, Math.min(floor, this.rope + direction * UNCLOG.ropeSpeed * dt));
    this.ropeMove = this.rope - before;
    this.still = this.ropeMove === 0 ? this.still + dt : 0;
    // Agility: switch tools on a fresh left / right press, hold interact to work.
    const move = Math.sign(agile.move ?? 0);
    if (move && move !== this.lastMove)
      this.tool = (this.tool + move + TOOLS.length) % TOOLS.length;
    this.lastMove = move;
    this.using = !!agile.interactHeld;
    const blocker = this.blocker;
    if (this.using && blocker && this.inZone) {
      if (TOOLS[this.tool] !== blocker.tool) {
        this.wrongAt = this.age;
      } else if (this.still >= UNCLOG.steady) {
        blocker.progress = Math.min(1, blocker.progress + UNCLOG.work * dt);
        if (blocker.progress >= 1) {
          blocker.cleared = true;
          for (let i = 0; i < 14; i++)
            this.debris.push({ depth: blocker.depth, i, at: this.age, kind: blocker.kind });
          stage?.sounds?.stone?.(0.4);
        }
      }
    } else if (blocker && !this.inZone) blocker.progress = Math.max(0, blocker.progress - dt * 0.2);
    this.debris = this.debris.filter((piece) => this.age - piece.at < 1.4);
    if (this.allCleared && this.rope <= 4) {
      this.visible = false;
      this.done = true;
      return 'done';
    }
    return null;
  }
}
