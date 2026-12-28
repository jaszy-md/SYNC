import {
  CRAFT_STATES as S,
  CRAFT_STEPS,
  createCraftParts,
  CLOSE,
  HAMMER_STORAGE,
  HITS_REQUIRED,
  contains,
} from '../../../shared/crafting/craftingConfig.js';
import { hitPart, snapPart, placementTarget } from './dragPlacement.js';
import {
  startStrike,
  hammerTarget,
  smooth,
  hitHammer,
  hammerActionPoint,
} from './hammerInteraction.js';
import {
  createHammer,
  equipHammer,
  aimHammer,
  returnHammer,
  advanceHammer,
} from './hammerEquipment.js';

export class PlankCrafting {
  constructor(onImpact = () => {}) {
    this.state = S.AVAILABLE;
    this.owner = null;
    this.visible = false;
    this.parts = createCraftParts();
    this.hammer = createHammer();
    this.held = null;
    this.hover = null;
    this.cursor = { x: 220, y: 200 };
    this.method = { type: 'mouse' };
    this.age = 0;
    this.closePressedAt = null;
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
  get drag() {
    return this.held?.part ? this.held : null;
  }
  get placement() {
    return this.drag ? placementTarget(this.drag.part, this.parts) : null;
  }
  get targetNail() {
    return this.hammer.equipped ? this.hammer.target : null;
  }
  get hoverNail() {
    return this.hammer.equipped ? hammerTarget(this.cursor, this.nails) : null;
  }
  get interactionState() {
    if (this.held) return this.placement || this.targetNail ? 'valid-placement' : 'held';
    return this.hover ? 'hovered' : 'idle';
  }
  open(player) {
    if (this.busy || this.state === S.DELIVERED) return false;
    this.owner = player.id;
    this.method = player.inputMethod ?? { type: 'mouse' };
    this.age = 0;
    this.closePressedAt = null;
    if (this.state === S.AVAILABLE) this.state = S.INTRO;
    else this.visible = true;
    return true;
  }
  cancelPointer(immediate = false) {
    if (this.drag) Object.assign(this.drag.part, this.drag.part.home);
    this.held = null;
    this.hover = null;
    if (this.hammer.state !== 'available') returnHammer(this.hammer, immediate);
    this.mouseOffset = null;
  }
  close() {
    if (this.state === S.COMPLETE) return false;
    this.cancelPointer(true);
    if (this.state === S.INTRO) this.state = S.PLANKS;
    this.visible = false;
    this.owner = null;
    return true;
  }
  impact(nail) {
    nail.visualHits = nail.visualHits ?? nail.hits;
    nail.depthTween = { from: nail.visualHits, elapsed: 0, duration: 0.06 };
    nail.hits++;
    nail.feedback = nail.hits === HITS_REQUIRED ? 0.55 : 0;
    nail.impact = 0.18;
    this.onImpact();
    this.vibrate?.();
    for (let i = 0; i < 7; i++)
      this.particles.push({
        x: nail.target.x,
        y: nail.target.y,
        vx: (i - 3) * 28,
        vy: -55 - (i % 3) * 35,
        life: 0.35,
      });
  }
  update(dt, stage) {
    this.age += dt;
    this.opacity = Math.max(0, Math.min(1, this.opacity + dt * (this.visible ? 5 : -5)));
    for (const part of this.parts) {
      if (part.depthTween) {
        const tween = part.depthTween;
        tween.elapsed = Math.min(tween.duration, tween.elapsed + dt);
        part.visualHits =
          tween.from + (part.hits - tween.from) * smooth(tween.elapsed / tween.duration);
        if (tween.elapsed === tween.duration) part.depthTween = null;
      }
      part.feedback = Math.max(0, part.feedback - dt);
      part.impact = Math.max(0, (part.impact ?? 0) - dt);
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
      stage &&
      this.owner !== null &&
      (stage.respawns[this.owner] ||
        stage.sinking[this.owner] ||
        !stage.players[this.owner]?.grounded)
    ) {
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
    if (this.visible && this.state === S.HAMMER) {
      advanceHammer(
        this.hammer,
        dt,
        this.nails,
        (nail) => this.impact(nail),
        () => {
          if (this.method.type !== 'mouse') this.cursor = hammerActionPoint(this.hammer);
        },
      );
      if (
        this.hammer.state === 'finished' &&
        this.nails.every((nail) => nail.hits === HITS_REQUIRED)
      ) {
        this.state = S.COMPLETE;
        this.age = 0;
        this.held = null;
        returnHammer(this.hammer, true);
      }
    }
    if (this.state === S.COMPLETE && this.visible && this.age >= 1.45 && stage) {
      stage.plank.finishCrafting(stage.players[this.owner]);
      this.state = S.DELIVERED;
      this.visible = false;
      this.owner = null;
      this.cancelPointer();
    }
  }
  move(point) {
    if (!this.visible || this.state === S.COMPLETE || this.hammer.strike) return;
    this.cursor = {
      x: Math.max(18, Math.min(942, point.x)),
      y: Math.max(18, Math.min(472, point.y)),
    };
    if (this.drag) {
      const part = this.drag.part;
      part.x = Math.max(part.w / 2 + 28, Math.min(932 - part.w / 2, this.cursor.x + this.drag.dx));
      part.y = Math.max(168 + part.h / 2, Math.min(440 - part.h / 2, this.cursor.y + this.drag.dy));
      part.angle = 0;
    }
    this.hover =
      this.hammer.equipped && hitHammer(this.cursor, this.hammer)
        ? 'active-hammer'
        : (this.parts.find(
            (part) => part.phase === this.state && !part.placed && hitPart(this.cursor, part),
          )?.id ??
          (this.state === S.HAMMER && hitPart(this.cursor, HAMMER_STORAGE) ? 'hammer' : null));
  }
  pointerMove(point) {
    if (this.method.type !== 'mouse') {
      this.mouseOffset = this.drag
        ? { x: this.cursor.x - point.x, y: this.cursor.y - point.y }
        : null;
      this.method = { type: 'mouse' };
    }
    this.move({ x: point.x + (this.mouseOffset?.x ?? 0), y: point.y + (this.mouseOffset?.y ?? 0) });
  }
  pointerDown(point) {
    this.pointerMove(point);
    return this.activate();
  }
  pointerUp() {
    /* Click-to-carry deliberately survives releasing the button. */
  }
  activate() {
    if (!this.visible || this.hammer.strike) return false;
    const point = this.cursor;
    if (contains(point, CLOSE)) {
      this.closePressedAt = this.age;
      return this.close();
    }
    if (this.state === S.COMPLETE) return false;
    if (this.hammer.state === 'returning') return false;
    if (this.hammer.equipped) {
      if (this.hammer.state !== 'ready') return false;
      if (hitHammer(point, this.hammer)) return startStrike(this.hammer);
      const nail = hammerTarget(point, this.nails);
      if (!nail) return false;
      if (nail !== this.hammer.target) return aimHammer(this.hammer, nail);
      return false;
    }
    if (this.drag) {
      const part = this.drag.part;
      if (!snapPart(part, this.parts)) return false;
      this.held = null;
      if (this.parts.filter((p) => p.phase === this.state).every((p) => p.placed)) {
        this.state = CRAFT_STEPS[this.stepIndex + 1].state;
        this.age = 0;
      }
      return true;
    }
    if (this.state === S.HAMMER && hitPart(point, HAMMER_STORAGE)) {
      this.held = { tool: 'hammer' };
      equipHammer(this.hammer, this.nails);
      return true;
    }
    const part = [...this.parts]
      .reverse()
      .find((p) => p.phase === this.state && !p.placed && hitPart(point, p));
    if (!part) return false;
    this.held = { part, dx: part.x - point.x, dy: part.y - point.y };
    return true;
  }
  cycleTarget(direction) {
    if (!this.hammer.equipped || this.hammer.state !== 'ready') return;
    const nails = this.nails.filter((nail) => nail.hits < 3);
    const index = nails.indexOf(this.hammer.target);
    aimHammer(this.hammer, nails[(index + direction + nails.length) % nails.length]);
  }
  handleControls(dt, command) {
    if (!command || command.player !== this.owner || !this.busy) return;
    if (command.close) {
      this.close();
      return;
    }
    if (!this.visible) return;
    if (command.x || command.y || command.primary || command.cancel || command.targetStep) {
      this.method = command.method;
      this.mouseOffset = null;
      this.vibrate = command.vibrate;
    }
    if (command.cancel) {
      this.cancelPointer();
      return;
    }
    if (this.hammer.equipped && command.targetStep) {
      this.cycleTarget(command.targetStep);
      return;
    }
    const speed = command.method.type === 'controller' ? 280 : 245;
    if ((command.x || command.y) && !(this.hammer.equipped && command.dpadActive))
      this.move({
        x: this.cursor.x + (command.x ?? 0) * speed * dt,
        y: this.cursor.y + (command.y ?? 0) * speed * dt,
      });
    if (command.primary) this.activate();
  }
}
