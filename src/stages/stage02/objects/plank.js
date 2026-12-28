import { LAND, QUICKSAND } from '../stage02Layout.js';
import { drawCraftAsset } from '../../../shared/crafting/craftingAssets.js';
import { drawMaterials } from '../crafting/craftingView.js';
import { MATERIALS } from '../../../shared/crafting/craftingConfig.js';

import { PLANK_WORLD as W, crossingGeometry } from './plankConfig.js';

const THICKNESS = W.thickness;
const PATH = crossingGeometry();
const rotatePoint = (pose, x, y) => ({
  x: pose.x + Math.cos(pose.angle) * x - Math.sin(pose.angle) * y,
  y: pose.y + Math.sin(pose.angle) * x + Math.cos(pose.angle) * y,
});
const PLACE_X = LAND.lower.x + 12;

export class Plank {
  constructor() {
    this.state = 'materials';
    this.carrier = null;
    this.pose = { x: LAND.nearBank.x - 40, y: LAND.nearBank.y - THICKNESS, angle: 0 };
    this.crossing = {
      x: PATH.x,
      y: PATH.rightY,
      w: PATH.w,
      h: PATH.leftY - PATH.rightY + THICKNESS,
      slope: (PATH.rightY - PATH.leftY) / PATH.w,
      surfaceY: (x) => this.surfaceY(x),
      stepHeight: THICKNESS + 2,
    };
    this.warning = { started: false, age: 0 };
    this.helper = null;
    this.crossed = new Set();
    this.approached = new Set();
    this.thanked = false;
    this.speech = null;
    this.elapsed = 0;
    this.auto = null;
    this.safeCheckpoint = false;
  }
  get solids() {
    return ['placed', 'unstable'].includes(this.state) ? [this.crossing] : [];
  }
  canDiscover(player) {
    return (
      this.state === 'materials' &&
      player.grounded &&
      !player.hanging &&
      player.x >= LAND.lower.x &&
      player.x < LAND.nearBank.x &&
      Math.abs(player.x + player.w / 2 - (MATERIALS.x + MATERIALS.w / 2)) <= 80 &&
      Math.abs(player.y + player.h - LAND.lower.y) <= 2
    );
  }
  finishCrafting(player) {
    this.state = 'auto-carry';
    this.carrier = this.helper = player.id;
    this.pose = this.carriedPose(player);
    this.auto = { phase: 'turn', elapsed: 0 };
  }
  controls(player, dt) {
    if (!this.auto || player.id !== this.helper) return null;
    if (!['walk', 'step-back'].includes(this.auto.phase))
      return { move: 0, jump: false, crouch: false };
    const delta = (this.auto.phase === 'step-back' ? LAND.lower.x + 36 : PLACE_X) - player.x;
    // Use normal movement and collisions, with a clamped last walking step.
    return {
      move: dt > 0 ? Math.sign(delta) * Math.min(0.5, Math.abs(delta) / (240 * dt)) : 0,
      jump: false,
      crouch: false,
    };
  }
  canPickUp() {
    return false;
  }
  interact() {
    return false;
  }
  carriedPose(player) {
    return { x: player.x + player.w / 2, y: player.y + 16, angle: -0.12 };
  }
  recover() {
    // A respawn during the short sequence resumes it with the same carrier.
    if (!this.auto) return;
    this.auto = { phase: 'return', elapsed: 0 };
  }
  surfaceY(x) {
    const offset = this.wobble();
    return PATH.leftY + ((x - offset.x - PATH.x) / PATH.w) * (PATH.rightY - PATH.leftY) + offset.y;
  }
  wobble() {
    if (!this.warning.started || !['placed', 'unstable'].includes(this.state))
      return { x: 0, y: 0 };
    const strength = Math.min(1, this.warning.age / W.warning.rampTime);
    const phase = this.warning.age * W.warning.frequency * Math.PI * 2;
    return {
      x: Math.cos(phase) * W.warning.intensity * 0.25 * strength,
      y: (Math.sin(phase) * W.warning.intensity + W.warning.sag) * strength,
    };
  }
  onSurface(player) {
    const center = player.x + player.w / 2;
    return (
      player.grounded &&
      center >= PATH.x &&
      center <= PATH.x + PATH.w &&
      Math.abs(player.y + player.h - this.surfaceY(center)) < 2
    );
  }
  everyoneSafe(stage) {
    return stage.players.every(
      (player) =>
        !stage.sinking[player.id] &&
        !stage.respawns[player.id] &&
        player.grounded &&
        !player.hanging &&
        player.x >= LAND.lower.x &&
        !this.onSurface(player) &&
        Object.values(LAND).some(
          (bank) =>
            player.x >= bank.x &&
            player.x + player.w <= bank.x + bank.w &&
            Math.abs(player.y + player.h - bank.y) < 1,
        ),
    );
  }
  visiblePose() {
    const offset = this.wobble();
    return { ...this.pose, x: this.pose.x + offset.x, y: this.pose.y + offset.y };
  }
  update(dt, stage) {
    // Remember the waiting partner before they jump as placement finishes.
    if (this.auto)
      for (const player of stage.players)
        if (
          player.id !== this.helper &&
          player.grounded &&
          player.x + player.w / 2 <= QUICKSAND.x &&
          !stage.sinking[player.id] &&
          !stage.respawns[player.id]
        )
          this.approached.add(player.id);
    if (this.auto) {
      const player = stage.players[this.helper];
      if (stage.respawns[this.helper] || stage.sinking[this.helper]) return;
      this.auto.elapsed += dt;
      if (this.auto.phase === 'step-back') {
        if (Math.abs(player.x - (LAND.lower.x + 36)) < 0.5 && player.grounded) {
          player.facing = -1;
          this.auto = null;
        }
        return;
      }
      if (this.auto.phase === 'return') {
        // Interrupted carries resume on the safe bank through Stage2's respawn checkpoint.
        this.state = 'auto-carry';
        this.auto = { phase: 'turn', elapsed: 0 };
      }
      if (this.state === 'auto-carry') {
        player.facing = -1;
        this.pose = this.carriedPose(player);
        if (this.auto.phase === 'turn' && this.auto.elapsed >= W.placement.turn)
          this.auto = { phase: 'walk', elapsed: 0 };
        if (this.auto.phase === 'walk' && Math.abs(player.x - PLACE_X) < 0.5 && player.grounded) {
          this.state = 'auto-place';
          this.auto = { phase: 'place', elapsed: 0 };
          this.from = { ...this.pose };
        }
      } else if (this.state === 'auto-place') {
        const t = Math.min(1, this.auto.elapsed / W.placement.duration);
        const ease = t * t * (3 - 2 * t);
        this.pose = {
          x: this.from.x + (PATH.pose.x - this.from.x) * ease,
          y: this.from.y + (PATH.pose.y - this.from.y) * t * t,
          angle:
            this.from.angle +
            (PATH.angle - this.from.angle) * ease -
            Math.sin(Math.PI * t) * W.placement.arc,
        };
        if (t === 1) {
          this.state = 'placed';
          this.pose = { ...PATH.pose };
          this.carrier = null;
          this.auto = { phase: 'step-back', elapsed: 0 };
          for (const other of stage.players) {
            const center = other.x + other.w / 2,
              top = this.surfaceY(center);
            if (
              other.grounded &&
              center >= PATH.x &&
              center <= PATH.x + PATH.w &&
              other.y + other.h >= top &&
              other.y + other.h - top <= THICKNESS + 2
            )
              other.y = top - other.h;
          }
        }
      }
      return;
    }
    if (this.state === 'falling') {
      this.elapsed = Math.min(W.fall.duration, this.elapsed + dt);
      const t = this.elapsed / W.fall.duration;
      const angle = this.fallFrom.angle - W.fall.angle * t * t;
      const pivot = {
        x: this.fallPivot.x - W.fall.slide * t * t,
        y: this.fallPivot.y + W.fall.drop * t * t,
      };
      const relative = rotatePoint({ x: 0, y: 0, angle }, PATH.length / 2, -THICKNESS / 2);
      this.pose = { x: pivot.x - relative.x, y: pivot.y - relative.y, angle };
      if (t === 1) {
        this.state = 'sinking';
        this.elapsed = 0;
        this.sinkFrom = { ...this.pose };
      }
      return;
    }
    if (this.state === 'sinking') {
      this.elapsed = Math.min(W.sink.duration, this.elapsed + dt);
      this.pose = {
        ...this.sinkFrom,
        y: this.sinkFrom.y + this.elapsed * W.sink.speed,
        angle: this.sinkFrom.angle - (W.sink.tilt * this.elapsed) / W.sink.duration,
      };
      if (this.elapsed === W.sink.duration) {
        this.state = 'consumed';
        this.speech = null;
      }
      return;
    }
    if (!['placed', 'unstable'].includes(this.state)) return;
    if (this.warning.started) this.warning.age += dt;
    if (!this.thanked)
      for (const player of stage.players) {
        if (player.id === this.helper || stage.sinking[player.id] || stage.respawns[player.id])
          continue;
        if (player.grounded && player.x + player.w / 2 <= QUICKSAND.x)
          this.approached.add(player.id);
        if (this.approached.has(player.id) && this.onSurface(player)) {
          this.crossed.add(player.id);
          const progress = (player.x + player.w / 2 - QUICKSAND.x) / QUICKSAND.w;
          if (progress >= W.warning.start && !this.warning.started) {
            this.warning.started = true;
            this.warning.age = 0;
            this.state = 'unstable';
          }
        }
        if (
          this.crossed.has(player.id) &&
          player.grounded &&
          player.x >= LAND.lower.x &&
          !this.onSurface(player) &&
          Math.abs(player.y + player.h - LAND.lower.y) < 1
        ) {
          this.thanked = true;
          this.speech = { index: player.id, until: stage.time + 2 };
        }
      }
    if (this.thanked && this.everyoneSafe(stage)) {
      this.elapsed += dt;
      if (this.elapsed >= W.fall.wait) {
        this.pose = this.visiblePose();
        this.fallFrom = { ...this.pose };
        this.fallPivot = rotatePoint(this.pose, PATH.length / 2, -THICKNESS / 2);
        this.state = 'falling';
        this.elapsed = 0;
        this.safeCheckpoint = true;
      }
    } else this.elapsed = 0;
  }
  draw(ctx) {
    if (this.state === 'consumed') return;
    if (this.state === 'materials') {
      drawMaterials(ctx);
      return;
    }
    const submerged = ['falling', 'sinking'].includes(this.state);
    ctx.save();
    if (submerged) {
      // Hide timber behind existing bank faces and the opaque mud surface, never by fading it.
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(1200, 0);
      ctx.lineTo(1200, LAND.lower.y);
      ctx.lineTo(LAND.lower.x, LAND.lower.y);
      ctx.lineTo(LAND.lower.x, QUICKSAND.y);
      ctx.lineTo(QUICKSAND.x, QUICKSAND.y);
      ctx.lineTo(QUICKSAND.x, LAND.low.y);
      ctx.lineTo(0, LAND.low.y);
      ctx.closePath();
      ctx.clip();
    }
    const pose = this.visiblePose();
    drawCraftAsset(ctx, 'crossing', pose.x, pose.y, PATH.length, THICKNESS, pose.angle);
    ctx.restore();
    if (submerged && W.sink.ripples) {
      ctx.save();
      ctx.strokeStyle = '#ad9152';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(
        QUICKSAND.x + QUICKSAND.w * 0.45,
        QUICKSAND.y,
        12 + Math.sin(this.elapsed * 5) * 4,
        3,
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
      ctx.restore();
    }
  }
}
