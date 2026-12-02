import {
  CRAFT_STATES as S,
  CRAFT_STEPS,
  createCraftParts,
  CLOSE,
  HAMMER_HOME,
  HITS_REQUIRED,
  contains,
} from './craftingConfig.js';
import { hitPart, snapPart } from './dragPlacement.js';
import { swingHammer } from './hammerInteraction.js';

export class BridgeCrafting {
  constructor(onImpact = () => {}) {
    this.state = S.AVAILABLE;
    this.owner = null;
    this.visible = false;
    this.parts = createCraftParts();
    this.hammer = { ...HAMMER_HOME, selected: false, angle: 0, previous: null };
    this.drag = null;
    this.hover = null;
    this.age = 0;
    this.opacity = 0;
    this.particles = [];
    this.onImpact = onImpact;
  }

  get busy() {
    return this.visible || this.state === S.INTRO;
  }
  get stepIndex() {
    return CRAFT_STEPS.findIndex((step) => step.state === this.state);
  }
  get nails() {
    return this.parts.filter((part) => part.kind === 'nail');
  }

  open(player) {
    if (this.busy || this.state === S.DELIVERED) return false;
    this.owner = player.id;
    this.age = 0;
    if (this.state === S.AVAILABLE) this.state = S.INTRO;
    else this.visible = true;
    return true;
  }

  cancelPointer() {
    if (this.drag) Object.assign(this.drag.part, this.drag.part.home);
    this.drag = null;
    this.hammer.selected = false;
    this.hammer.previous = null;
    this.nails.forEach((nail) => (nail.armed = false));
  }

  close() {
    if (this.state === S.COMPLETE) return false;
    this.cancelPointer();
    if (this.state === S.INTRO) this.state = S.PLANKS;
    this.visible = false;
    this.owner = null;
    return true;
  }

  update(dt, stage) {
    this.age += dt;
    this.opacity = Math.max(0, Math.min(1, this.opacity + dt * (this.visible ? 5 : -5)));
    for (const part of this.parts) {
      part.feedback = Math.max(0, part.feedback - dt);
      part.snapRemaining = Math.max(0, (part.snapRemaining ?? 0) - dt);
    }
    this.particles = this.particles.filter((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
      return p.life > 0;
    });
    if (
      this.owner !== null &&
      (stage.respawns[this.owner] ||
        stage.sinking[this.owner] ||
        !stage.players[this.owner]?.grounded)
    ) {
      // Completed work survives losing the crafter; another player can collect it.
      if (this.state === S.COMPLETE) {
        this.visible = false;
        this.owner = null;
      } else this.close();
      return;
    }
    if (this.state === S.INTRO && this.age >= 1.65) {
      this.state = S.PLANKS;
      this.visible = true;
      this.age = 0;
    }
    if (this.state === S.COMPLETE && this.visible && this.age >= 1.45) {
      const player = stage.players[this.owner];
      stage.plank.finishCrafting(player);
      this.state = S.DELIVERED;
      this.visible = false;
      this.owner = null;
      this.cancelPointer();
    }
  }

  pointerDown(point) {
    if (!this.visible) return false;
    if (contains(point, CLOSE)) {
      this.close();
      return true;
    }
    if (this.state === S.COMPLETE) return true;
    if (this.state === S.HAMMER) {
      if (this.hammer.selected) {
        if (contains(point, { x: 710, y: 140, w: 222, h: 308 })) this.cancelPointer();
        return true;
      }
      if (contains(point, { x: 768, y: 346, w: 120, h: 112 })) {
        this.hammer.selected = true;
        this.hammer.previous = null;
      }
      return true;
    }
    const part = [...this.parts]
      .reverse()
      .find((item) => item.phase === this.state && !item.placed && hitPart(point, item));
    if (part) this.drag = { part, dx: part.x - point.x, dy: part.y - point.y };
    return true;
  }

  pointerMove(point, timestamp) {
    if (!this.visible || this.state === S.COMPLETE) return;
    this.hover =
      this.parts.find((part) => part.phase === this.state && !part.placed && hitPart(point, part))
        ?.id ?? null;
    if (this.drag) {
      this.drag.part.x = Math.max(25, Math.min(935, point.x + this.drag.dx));
      this.drag.part.y = Math.max(140, Math.min(440, point.y + this.drag.dy));
      this.drag.part.angle = 0;
    } else if (this.state === S.HAMMER && this.hammer.selected) {
      const nail = swingHammer(this.hammer, point, timestamp, this.nails);
      if (!nail) return;
      this.onImpact();
      for (let i = 0; i < 7; i++)
        this.particles.push({
          x: nail.target.x,
          y: nail.target.y,
          vx: (i - 3) * 28,
          vy: -55 - (i % 3) * 35,
          life: 0.35,
        });
      if (this.nails.every((item) => item.hits === HITS_REQUIRED)) {
        this.state = S.COMPLETE;
        this.age = 0;
        this.hammer.selected = false;
      }
    }
  }

  pointerUp() {
    if (!this.drag || !this.visible) return;
    snapPart(this.drag.part, this.parts);
    this.drag = null;
    if (this.parts.filter((part) => part.phase === this.state).every((part) => part.placed)) {
      this.state = CRAFT_STEPS[this.stepIndex + 1].state;
      this.age = 0;
    }
  }
}
