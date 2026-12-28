import { AGILITY, STRENGTH } from '../../../shared/powers/ancientEnergy.js';

// Co-op window "Afzuigbuis": Agility's point of view inside the clogged pipe, hanging on
// Strength's rope. Strength moves the cleaner deeper or back (hold up / down) and has to keep
// the rope still while Agility works. Agility aims (move / stick), switches tool and holds
// interact: the spray dissolves slime and soaks crusted dirt, the brush sweeps leaves and
// scrubs soaked crust. Clearing every blob of a plug lets the air through to the next one.
export const TOOLS = ['spray', 'borstel'];
export const VIEW_CENTER = { x: 480, y: 262 };
// The tunnel view sits between Agility's tool panel (left, WASD side) and Strength's rope panel (right).
export const VIEW = { x: 222, y: 70, w: 516, h: 372 };
export const TOOL_SLOTS = [
  { x: 44, y: 150, w: 156, h: 88 },
  { x: 44, y: 246, w: 156, h: 88 },
];
const inside = (point, rect) =>
  point.x >= rect.x &&
  point.x <= rect.x + rect.w &&
  point.y >= rect.y &&
  point.y <= rect.y + rect.h;
export const UNCLOG = {
  depth: 460,
  zone: 22,
  ropeSpeed: 160,
  steady: 0.12,
  aimSpeed: 430,
  reach: 12,
  soak: 1.3,
  dissolve: 0.8,
  sweep: 1,
  scrub: 0.75,
  plugs: [
    {
      depth: 150,
      blobs: [
        [-90, -40, 'leaves'],
        [60, -70, 'leaves'],
        [100, 50, 'crust'],
        [-40, 80, 'leaves'],
        [0, 0, 'crust'],
      ],
    },
    {
      depth: 390,
      blobs: [
        [-100, 10, 'slime'],
        [80, -60, 'crust'],
        [10, 90, 'slime'],
        [-30, -85, 'crust'],
        [95, 70, 'leaves'],
      ],
    },
  ],
};
const clampX = (x) => Math.max(VIEW.x + 20, Math.min(VIEW.x + VIEW.w - 20, x));
const clampY = (y) => Math.max(VIEW.y + 20, Math.min(VIEW.y + VIEW.h - 30, y));
const RADIUS = { leaves: 30, crust: 34, slime: 32 };

export class UnclogTask {
  constructor() {
    this.visible = false;
    this.done = false;
    this.age = 0;
    this.rope = 0;
    this.still = 0;
    this.tool = 0;
    this.aim = { ...VIEW_CENTER };
    this.using = false;
    this.pointerHeld = false;
    this.kind = 'unclog';
    this.hint = null;
    this.effects = [];
    this.plugs = UNCLOG.plugs.map((plug) => ({
      depth: plug.depth,
      cleared: false,
      clearedAt: null,
      blobs: plug.blobs.map(([x, y, kind]) => ({
        x: VIEW_CENTER.x + x,
        y: VIEW_CENTER.y + y,
        r: RADIUS[kind],
        kind,
        dirt: 1,
        wet: 0,
      })),
    }));
  }

  get busy() {
    return this.visible;
  }

  get allCleared() {
    return this.plugs.every((plug) => plug.cleared);
  }

  // The first plug that is still there blocks the way deeper.
  get blocker() {
    return this.plugs.find((plug) => !plug.cleared) ?? null;
  }

  get inZone() {
    const { blocker } = this;
    return !!blocker && Math.abs(blocker.depth - this.rope) <= UNCLOG.zone;
  }

  target() {
    if (!this.inZone) return null;
    return (
      this.blocker.blobs.find(
        (blob) =>
          blob.dirt > 0 &&
          Math.hypot(blob.x - this.aim.x, blob.y - this.aim.y) <= blob.r + UNCLOG.reach,
      ) ?? null
    );
  }

  // Mouse for Agility: click a tool slot to pick it, hold in the tunnel to aim and work.
  pointerDown(point) {
    const slot = TOOL_SLOTS.findIndex((rect) => inside(point, rect));
    if (slot >= 0) {
      this.tool = slot;
      return;
    }
    if (!inside(point, VIEW)) return;
    this.pointerMove(point);
    this.pointerHeld = true;
  }

  pointerMove(point) {
    if (!inside(point, VIEW)) return;
    this.aim.x = clampX(point.x);
    this.aim.y = clampY(point.y);
  }

  pointerUp() {
    this.pointerHeld = false;
  }

  cancelPointer() {
    this.pointerHeld = false;
  }

  open() {
    if (this.done || this.visible) return false;
    this.visible = true;
    this.age = 0;
    return true;
  }

  // One tool on one blob for one step. Returns a short hint when the tool does not fit.
  work(blob, dt) {
    const tool = TOOLS[this.tool];
    if (tool === 'spray') {
      if (blob.kind === 'slime') blob.dirt = Math.max(0, blob.dirt - UNCLOG.dissolve * dt);
      else if (blob.kind === 'crust') blob.wet = Math.min(1, blob.wet + UNCLOG.soak * dt);
      else return 'Bladeren veeg je weg met de borstel.';
      this.effect('foam');
      return null;
    }
    if (blob.kind === 'leaves') blob.dirt = Math.max(0, blob.dirt - UNCLOG.sweep * dt);
    else if (blob.kind === 'crust' && blob.wet >= 1)
      blob.dirt = Math.max(0, blob.dirt - UNCLOG.scrub * dt);
    else if (blob.kind === 'crust') return 'Te hard. Eerst inweken met de spray.';
    else return 'Dit slijm smeert alleen uit. Los het op met de spray.';
    this.effect('scrub');
    return null;
  }

  effect(kind, at = this.aim) {
    if (this.effects.length > 160) return;
    const i = this.effects.length;
    this.effects.push({ kind, x: at.x, y: at.y, a: (i * 2.4) % (Math.PI * 2), at: this.age });
  }

  // Returns 'done' once every plug is gone and Strength has pulled Agility back to the mouth.
  update(dt, inputs, stage) {
    if (!this.visible) return null;
    this.age += dt;
    const agile = inputs[AGILITY] ?? {};
    const strong = inputs[STRENGTH] ?? {};
    const craft = agile.crafting;
    // Strength: the rope.
    const direction = (strong.crouch ? 1 : 0) - (strong.up ? 1 : 0);
    const blocker = this.blocker;
    const floor = blocker ? blocker.depth + UNCLOG.zone : UNCLOG.depth;
    const before = this.rope;
    this.rope = Math.max(0, Math.min(floor, this.rope + direction * UNCLOG.ropeSpeed * dt));
    this.ropeDirection = this.rope === before ? 0 : direction;
    this.still = this.rope === before ? this.still + dt : 0;
    // Agility: aim, switch tool, work.
    const ax = craft?.x ?? agile.move ?? 0;
    const ay = craft?.y ?? (agile.crouch ? 1 : 0) - (agile.up ? 1 : 0);
    this.aim.x = clampX(this.aim.x + ax * UNCLOG.aimSpeed * dt);
    this.aim.y = clampY(this.aim.y + ay * UNCLOG.aimSpeed * dt);
    if (craft?.cancel || agile.switchTool) this.tool = (this.tool + 1) % TOOLS.length;
    this.using = !!agile.interactHeld || this.pointerHeld;
    this.hint = null;
    if (this.using && blocker) {
      const blob = this.target();
      if (!this.inZone) this.hint = 'far';
      else if (this.still < UNCLOG.steady) this.hint = 'steady';
      else if (blob) {
        const message = this.work(blob, dt);
        if (message) this.hint = message;
        if (blob.dirt <= 0) {
          for (let i = 0; i < 8; i++) this.effect('sparkle', blob);
          stage?.sounds?.magic?.();
        }
      }
      if (blocker.blobs.every((blob) => blob.dirt <= 0)) {
        blocker.cleared = true;
        blocker.clearedAt = this.age;
        stage?.sounds?.stone?.(0.6);
      }
    }
    this.effects = this.effects.filter((effect) => this.age - effect.at < 0.8);
    if (this.allCleared && this.rope <= 4) {
      this.visible = false;
      this.pointerHeld = false;
      this.done = true;
      return 'done';
    }
    return null;
  }
}
