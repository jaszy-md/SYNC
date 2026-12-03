import { LAND, QUICKSAND } from '../stage02Layout.js';
import { drawCraftAsset } from '../crafting/craftingAssets.js';
import { drawMaterials } from '../crafting/craftingView.js';
import { MATERIALS } from '../crafting/craftingConfig.js';

const THICKNESS = 10;
export const CROSSING_TIMING = { turn: 0.3, place: 0.8, wait: 1.1, break: 0.6, sink: 2 };
const SUPPORT = { x: QUICKSAND.x - 24, y: LAND.lower.y, w: 24, h: LAND.low.y - LAND.lower.y };
const PLANK_PATH = { x: SUPPORT.x, y: LAND.lower.y - THICKNESS, w: QUICKSAND.w + 48, h: THICKNESS };
const PLACE_X = LAND.lower.x + 12;

export class Plank {
  constructor() {
    this.state = 'materials';
    this.carrier = null;
    this.pose = { x: LAND.nearBank.x - 40, y: LAND.nearBank.y - THICKNESS, angle: 0 };
    this.crossing = { ...PLANK_PATH };
    this.support = { ...SUPPORT };
    this.helper = null;
    this.crossed = new Set();
    this.approached = new Set();
    this.thanked = false;
    this.speech = null;
    this.elapsed = 0;
    this.auto = null;
    this.safeCheckpoint = false;
    this.fragments = [];
  }
  get solids() {
    return ['placed', 'breaking'].includes(this.state) ? [this.crossing, this.support] : [];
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
    return { x: player.x + player.w / 2 - PLANK_PATH.w / 2, y: player.y + 16, angle: -0.12 };
  }
  recover() {
    // A respawn during the short sequence resumes it with the same carrier.
    if (!this.auto) return;
    this.auto = { phase: 'return', elapsed: 0 };
  }
  stepOnto(player, move, dt) {
    if (!this.solids.length || !player.grounded || move >= 0) return;
    const edge = PLANK_PATH.x + PLANK_PATH.w;
    if (
      player.x >= edge - player.w &&
      player.x - 240 * dt < edge &&
      player.x < edge + 4 &&
      Math.abs(player.y + player.h - LAND.lower.y) < 1
    )
      player.y = PLANK_PATH.y - player.h;
  }
  everyoneSafe(stage) {
    return stage.players.every(
      (player) =>
        !stage.sinking[player.id] &&
        !stage.respawns[player.id] &&
        player.grounded &&
        !player.hanging &&
        player.x >= LAND.lower.x &&
        player.y + player.h <= LAND.lower.y &&
        !(
          player.x < PLANK_PATH.x + PLANK_PATH.w &&
          player.x + player.w > PLANK_PATH.x &&
          Math.abs(player.y + player.h - PLANK_PATH.y) < 1
        ),
    );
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
        if (this.auto.phase === 'turn' && this.auto.elapsed >= CROSSING_TIMING.turn)
          this.auto = { phase: 'walk', elapsed: 0 };
        if (this.auto.phase === 'walk' && Math.abs(player.x - PLACE_X) < 0.5 && player.grounded) {
          this.state = 'auto-place';
          this.auto = { phase: 'place', elapsed: 0 };
          this.from = { ...this.pose };
        }
      } else if (this.state === 'auto-place') {
        const t = Math.min(1, this.auto.elapsed / CROSSING_TIMING.place);
        const ease = t * t * (3 - 2 * t);
        this.pose = {
          x: this.from.x + (PLANK_PATH.x - this.from.x) * ease,
          y: this.from.y + (PLANK_PATH.y - this.from.y) * t * t,
          angle: this.from.angle * (1 - ease) - Math.sin(Math.PI * t) * 0.22,
        };
        if (t === 1) {
          this.state = 'placed';
          this.pose = { x: PLANK_PATH.x, y: PLANK_PATH.y, angle: 0 };
          this.carrier = null;
          this.auto = { phase: 'step-back', elapsed: 0 };
          for (const other of stage.players)
            if (
              other.grounded &&
              other.x < PLANK_PATH.x + PLANK_PATH.w &&
              other.x + other.w > PLANK_PATH.x &&
              other.y + other.h > PLANK_PATH.y &&
              other.y + other.h <= PLANK_PATH.y + THICKNESS
            )
              other.y = PLANK_PATH.y - other.h;
        }
      }
      return;
    }
    if (this.state === 'sinking') {
      this.elapsed = Math.min(CROSSING_TIMING.sink, this.elapsed + dt);
      this.fragments = this.fragmentPoses();
      if (this.elapsed === CROSSING_TIMING.sink) {
        this.state = 'consumed';
        this.fragments = [];
        this.speech = null;
      }
      return;
    }
    if (this.state === 'breaking') {
      if (!this.everyoneSafe(stage)) {
        this.state = 'placed';
        this.elapsed = 0;
        return;
      }
      this.elapsed += dt;
      if (this.elapsed >= CROSSING_TIMING.break) {
        this.state = 'sinking';
        this.elapsed = 0;
        this.safeCheckpoint = true;
        this.fragments = this.fragmentPoses();
      }
      return;
    }
    if (this.state !== 'placed') return;
    if (!this.thanked)
      for (const player of stage.players) {
        if (player.id === this.helper || stage.sinking[player.id] || stage.respawns[player.id])
          continue;
        if (player.grounded && player.x + player.w / 2 <= QUICKSAND.x)
          this.approached.add(player.id);
        if (
          this.approached.has(player.id) &&
          player.grounded &&
          Math.abs(player.y + player.h - PLANK_PATH.y) < 1 &&
          player.x + player.w / 2 > QUICKSAND.x &&
          player.x + player.w / 2 < LAND.lower.x
        )
          this.crossed.add(player.id);
        if (
          this.crossed.has(player.id) &&
          player.grounded &&
          player.x >= LAND.lower.x &&
          player.y + player.h <= LAND.lower.y
        ) {
          this.thanked = true;
          this.speech = { index: player.id, until: stage.time + 2 };
        }
      }
    if (this.thanked && this.everyoneSafe(stage)) {
      this.elapsed += dt;
      if (this.elapsed >= CROSSING_TIMING.wait) {
        this.state = 'breaking';
        this.elapsed = 0;
      }
    } else this.elapsed = 0;
  }
  fragmentPoses() {
    const t = this.elapsed / CROSSING_TIMING.sink;
    return [-1, 1].map((side, i) => ({
      x: PLANK_PATH.x + PLANK_PATH.w * (i ? 0.75 : 0.25) + side * t * 9,
      y:
        PLANK_PATH.y +
        THICKNESS / 2 +
        t * (QUICKSAND.y - PLANK_PATH.y + 28) +
        i * Math.sin(t * Math.PI) * 8,
      w: PLANK_PATH.w / 2 - 2,
      h: THICKNESS,
      angle: side * (0.03 + t * 0.5),
      alpha: 1 - t * t,
    }));
  }
  draw(ctx) {
    if (this.state === 'consumed') return;
    if (this.state === 'materials') {
      drawMaterials(ctx);
      return;
    }
    if (this.state === 'sinking') {
      for (const [i, part] of this.fragments.entries()) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, 1200, QUICKSAND.y + 2);
        ctx.clip();
        ctx.globalAlpha *= part.alpha;
        drawCraftAsset(ctx, i ? 'plankB' : 'plankA', part.x, part.y, part.w, part.h, part.angle);
        ctx.restore();
      }
      ctx.save();
      ctx.globalAlpha *= Math.sin((this.elapsed / CROSSING_TIMING.sink) * Math.PI) * 0.6;
      ctx.strokeStyle = '#b59a52';
      ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const x = QUICKSAND.x + QUICKSAND.w * (i ? 0.75 : 0.25);
        ctx.beginPath();
        ctx.ellipse(x, QUICKSAND.y, 12 + this.elapsed * 8, 3, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    if (['placed', 'breaking'].includes(this.state)) {
      const { x, y, w, h } = this.support;
      ctx.fillStyle = '#493425';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#a47a46';
      for (let row = 0; row < h; row += 10) ctx.fillRect(x + 2, y + row, w - 4, 3);
    }
    if (this.state === 'breaking') {
      for (const [i, side] of [-1, 1].entries())
        drawCraftAsset(
          ctx,
          i ? 'plankB' : 'plankA',
          PLANK_PATH.x + PLANK_PATH.w * (i ? 0.75 : 0.25),
          PLANK_PATH.y + THICKNESS / 2 + this.elapsed * 3,
          PLANK_PATH.w / 2 - 1,
          THICKNESS,
          side * Math.sin(this.elapsed * 24) * 0.018,
        );
    } else
      drawCraftAsset(
        ctx,
        'crossing',
        this.pose.x + PLANK_PATH.w / 2,
        this.pose.y + THICKNESS / 2,
        PLANK_PATH.w,
        THICKNESS,
        this.pose.angle,
      );
  }
}
