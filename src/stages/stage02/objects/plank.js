import { LAND, QUICKSAND } from '../stage02Layout.js';

const THICKNESS = 10;
const DURATION = 0.65;
const SUPPORT = { x: QUICKSAND.x - 24, y: LAND.lower.y, w: 24, h: LAND.low.y - LAND.lower.y };
const BRIDGE = {
  x: SUPPORT.x,
  y: LAND.lower.y - THICKNESS,
  w: QUICKSAND.w + 48,
  h: THICKNESS,
};

export class Plank {
  constructor() {
    this.state = 'resting';
    this.carrier = null;
    this.pose = { x: LAND.nearBank.x - 40, y: LAND.nearBank.y - THICKNESS, angle: 0 };
    this.bridge = { ...BRIDGE };
    this.support = { ...SUPPORT };
    this.helper = null;
    this.crossed = new Set();
    this.approached = new Set();
    this.thanked = false;
    this.speech = null;
  }

  get solids() {
    return this.state === 'placed' ? [this.bridge, this.support] : [];
  }

  canPickUp(player) {
    return (
      this.state === 'resting' &&
      player.grounded &&
      !player.hanging &&
      player.x >= LAND.lower.x &&
      Math.abs(player.x + player.w / 2 - (this.pose.x + BRIDGE.w / 2)) <= 78 &&
      Math.abs(player.y + player.h - (this.pose.y + THICKNESS)) <= 12
    );
  }

  canPlace(player) {
    const center = player.x + player.w / 2;
    return (
      player.grounded &&
      !player.hanging &&
      center >= LAND.lower.x &&
      center <= LAND.lower.x + 82 &&
      Math.abs(player.y + player.h - LAND.lower.y) <= 2
    );
  }

  carriedPose(player) {
    return { x: player.x + player.w / 2 - BRIDGE.w / 2, y: player.y + 16, angle: -0.12 };
  }

  interact(player) {
    if (this.carrier === player.id) {
      this.pose = this.carriedPose(player);
      this.carrier = null;
      if (this.canPlace(player)) {
        this.state = 'falling';
        this.elapsed = 0;
        this.from = { ...this.pose };
        this.helper = player.id;
      } else if (player.grounded && player.x >= LAND.lower.x && !player.hanging) {
        this.state = 'resting';
        this.pose = { x: this.pose.x, y: player.y + player.h - THICKNESS, angle: 0 };
      } else this.recover();
      return true;
    }
    if (!this.canPickUp(player)) return false;
    this.state = 'carried';
    this.carrier = player.id;
    this.pose = this.carriedPose(player);
    return true;
  }

  recover() {
    if (this.state !== 'carried') return;
    const fresh = new Plank();
    this.state = fresh.state;
    this.pose = fresh.pose;
    this.carrier = null;
  }

  stepOnto(player, move, dt) {
    // Let walkers step over the board's 10px lip on the stone bank.
    if (this.state !== 'placed' || !player.grounded || move >= 0) return;
    const edge = BRIDGE.x + BRIDGE.w;
    if (
      player.x >= edge - player.w &&
      player.x - 240 * dt < edge &&
      player.x < edge + 4 &&
      Math.abs(player.y + player.h - LAND.lower.y) < 1
    )
      player.y = BRIDGE.y - player.h;
  }

  update(dt, stage) {
    if (this.state === 'carried') {
      const player = stage.players[this.carrier];
      if (
        stage.sinking[this.carrier] ||
        stage.respawns[this.carrier] ||
        player.y > QUICKSAND.y ||
        player.hanging
      )
        this.recover();
      else this.pose = this.carriedPose(player);
    }
    if (this.state === 'falling') {
      this.elapsed = Math.min(DURATION, this.elapsed + dt);
      const t = this.elapsed / DURATION;
      const ease = t * t * (3 - 2 * t);
      this.pose = {
        x: this.from.x + (BRIDGE.x - this.from.x) * ease,
        y: this.from.y + (BRIDGE.y - this.from.y) * t * t,
        angle: this.from.angle * (1 - ease) - Math.sin(Math.PI * t) * 0.42,
      };
      if (t === 1) {
        this.state = 'placed';
        this.pose = { x: BRIDGE.x, y: BRIDGE.y, angle: 0 };
        for (const player of stage.players) {
          if (
            player.grounded &&
            player.x < BRIDGE.x + BRIDGE.w &&
            player.x + player.w > BRIDGE.x &&
            player.y + player.h > BRIDGE.y &&
            player.y + player.h <= BRIDGE.y + THICKNESS
          )
            player.y = BRIDGE.y - player.h;
        }
      }
    }
    if (this.state !== 'placed' || this.thanked) return;
    for (const player of stage.players) {
      if (player.id === this.helper || stage.sinking[player.id] || stage.respawns[player.id])
        continue;
      if (player.grounded && player.x + player.w / 2 <= QUICKSAND.x) this.approached.add(player.id);
      if (
        this.approached.has(player.id) &&
        player.grounded &&
        Math.abs(player.y + player.h - BRIDGE.y) < 1 &&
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
  }

  draw(ctx, time) {
    // The left bank is lower: a timber bearing supports the horizontal bridge.
    const { x, y, w, h } = this.support;
    ctx.fillStyle = '#493425';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#a47a46';
    for (let row = 0; row < h; row += 10) ctx.fillRect(x + 2, y + row, w - 4, 3);
    ctx.save();
    ctx.translate(this.pose.x + BRIDGE.w / 2, this.pose.y + THICKNESS / 2);
    ctx.rotate(this.pose.angle);
    ctx.fillStyle = '#3e291d';
    ctx.fillRect(-BRIDGE.w / 2 - 1, -6, BRIDGE.w + 2, 12);
    ctx.fillStyle = '#986337';
    ctx.fillRect(-BRIDGE.w / 2, -5, BRIDGE.w, 10);
    ctx.fillStyle = '#d1a462';
    ctx.fillRect(-BRIDGE.w / 2, -5, BRIDGE.w, 2);
    ctx.fillStyle = '#694326';
    for (let grain = 12; grain < BRIDGE.w - 8; grain += 27)
      ctx.fillRect(-BRIDGE.w / 2 + grain, (grain % 3) - 1, 18, 2);
    for (const end of [-1, 1]) {
      ctx.fillStyle = '#d1b480';
      ctx.fillRect(end * (BRIDGE.w / 2 - 14) - 2, -4, 4, 8);
      ctx.fillStyle = '#443d30';
      ctx.fillRect(end * (BRIDGE.w / 2 - 14) - 1, -1, 2, 2);
    }
    if (this.state === 'resting') {
      ctx.globalAlpha *= 0.65 + Math.sin(time * 3) * 0.15;
      ctx.strokeStyle = '#e6cc86';
      ctx.strokeRect(-BRIDGE.w / 2 - 2, -7, BRIDGE.w + 4, 14);
    }
    ctx.restore();
  }
}
