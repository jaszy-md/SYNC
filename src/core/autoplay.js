// Shared base for a stage demo: a route is a generator that plays both players through the
// same inputs a keyboard or controller produces. It never moves players or solves puzzles itself.
const idleInput = () => ({
  move: 0,
  jump: false,
  crouch: false,
  up: false,
  interact: false,
  interactHeld: false,
  shoot: false,
});
const STEP = 1 / 120;
const MARGIN = 3;

export const centerX = (rect) => rect.x + rect.w / 2;
export const feet = (player) => player.y + player.h;
export const standsOn = (player, surface) =>
  player.grounded &&
  Math.abs(feet(player) - surface.y) <= 1 &&
  player.x + player.w > surface.x &&
  player.x < surface.x + surface.w;

export class Autoplay {
  constructor(stage) {
    this.stage = stage;
    this.active = true;
    this.label = '';
    this.inputs = [idleInput(), idleInput()];
    this.script = this.route();
  }

  // One simulation step: the running route fills in the inputs of both players.
  sample() {
    this.inputs = [idleInput(), idleInput()];
    if (this.script.next().done) this.active = false;
    return this.inputs;
  }

  player(id) {
    return this.stage.players[id];
  }

  *wait(seconds) {
    for (let t = 0; t < seconds; t += STEP) yield;
  }

  *until(condition) {
    while (!condition()) yield;
  }

  *press(id) {
    this.inputs[id].interact = true;
    this.inputs[id].interactHeld = true;
    yield;
  }

  // Keeps an input pressed until the condition is met.
  *hold(id, input, condition) {
    while (!condition()) {
      Object.assign(this.inputs[id], input);
      yield;
    }
  }

  // Walks the player's center to x and jumps whenever something blocks the way.
  *walk(id, x, { jump = true } = {}) {
    let lastX = null;
    let blocked = 0;
    while (true) {
      const player = this.player(id);
      const distance = x - centerX(player);
      if (Math.abs(distance) < 3 && player.grounded) return;
      blocked =
        lastX !== null && player.grounded && Math.abs(player.x - lastX) < 0.01 ? blocked + 1 : 0;
      lastX = player.x;
      if (Math.abs(distance) >= 3) this.inputs[id].move = Math.sign(distance);
      if (jump && blocked > 3) this.inputs[id].jump = true;
      yield;
    }
  }

  // Jumps from where the player stands and steers to x until they stand on the surface.
  // Waits beside a higher surface until the feet clear its top, so nobody bumps into its underside.
  *leap(id, surface, x = centerX(surface)) {
    this.inputs[id].jump = true;
    while (!standsOn(this.player(id), surface)) {
      const player = this.player(id);
      const distance = x - centerX(player);
      const move = Math.abs(distance) >= 3 ? Math.sign(distance) : 0;
      const nextX = player.x + move * MARGIN;
      const under =
        feet(player) > surface.y && nextX + player.w > surface.x && nextX < surface.x + surface.w;
      if (!under) this.inputs[id].move = move;
      yield;
    }
  }

  // Runs several routes in the same simulation steps until all of them are finished.
  *together(...routes) {
    let running = routes;
    while (true) {
      running = running.filter((route) => !route.next().done);
      if (!running.length) return;
      yield;
    }
  }

  draw(ctx) {
    if (!this.active) return;
    ctx.save();
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    const text = this.label ? `▶ AUTOPLAY · ${this.label}` : '▶ AUTOPLAY';
    const width = ctx.measureText(text).width + 24;
    ctx.fillStyle = '#061018cc';
    ctx.fillRect(600 - width / 2, 632, width, 22);
    ctx.fillStyle = '#d9f6ff';
    ctx.fillText(text, 600, 647);
    ctx.restore();
  }
}
