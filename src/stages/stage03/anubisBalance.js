import { SCALE_ITEMS, ANUBIS } from './anubisConfig.js';
export class AnubisBalance {
  constructor(items = SCALE_ITEMS) {
    this.items = items.map((list, owner) =>
      list.map((item, index) => {
        if (!Number.isInteger(item.weight) || item.weight <= 0)
          throw Error('Scale weights must be positive integers');
        return { ...item, owner, index, placed: false };
      }),
    );
    this.held = [null, null];
    this.angle = 0;
    this.velocity = 0;
    this.stable = 0;
    this.state = 'playing';
    this.syncAge = 0;
  }
  get weights() {
    return this.items.map((list) => list.reduce((n, p) => n + (p.placed ? p.weight : 0), 0));
  }
  pick(owner, index) {
    if (this.state !== 'playing' || this.held[owner] || !this.items[owner]?.[index]) return false;
    const item = this.items[owner][index];
    this.held[owner] = { item, wasPlaced: item.placed };
    item.placed = false;
    this.stable = 0;
    return true;
  }
  place(owner, onPan) {
    if (this.state !== 'playing' || !this.held[owner]) return false;
    this.held[owner].item.placed = !!onPan;
    this.held[owner] = null;
    this.stable = 0;
    return true;
  }
  cancel(owner) {
    if (!this.held[owner]) return;
    this.held[owner].item.placed = this.held[owner].wasPlaced;
    this.held[owner] = null;
    this.stable = 0;
  }
  update(dt) {
    const [left, right] = this.weights;
    const target =
      this.state === 'sync'
        ? 0
        : Math.max(-0.28, Math.min(0.28, ((right - left) / Math.max(1, left + right)) * 0.4));
    this.velocity += (target - this.angle) * 55 * dt;
    this.velocity *= Math.exp(-11 * dt);
    this.angle += this.velocity * dt;
    if (this.state === 'sync') {
      this.syncAge += dt;
      return;
    }
    const balanced =
      left > 0 &&
      left === right &&
      this.held.every((v) => v === null) &&
      Math.abs(this.angle) < 0.018 &&
      Math.abs(this.velocity) < 0.035;
    this.stable = balanced ? this.stable + dt : 0;
    if (this.stable >= ANUBIS.stableTime) {
      this.state = 'sync';
      this.syncAge = 0;
    }
  }
}
