import { WORLD } from './foundationLayout.js';

// Silent hint for the entrance: the sign with this animal opens the seal.
// It hops past once when the players arrive and leaves the screen on the other side.
const DELAY = 0.7;
const HOP = 0.4;
const AIR = 0.75;
const LENGTH = 112;
const START = -50;
const REST = { after: 5, time: 0.9 };

export class EntranceHare {
  age = -DELAY;
  gone = false;
  update(dt, s) {
    if (this.gone || s.scene !== 'exterior') return;
    this.age += dt;
    if (this.pose.x > s.camera.x + 700) this.gone = true;
  }
  get visible() {
    return this.age >= 0 && !this.gone;
  }
  get pose() {
    const restAt = REST.after * HOP,
      resting = this.age >= restAt && this.age < restAt + REST.time,
      age = resting ? restAt : this.age > restAt ? this.age - REST.time : Math.max(0, this.age),
      hops = Math.floor(age / HOP + 1e-9),
      air = resting ? 0 : Math.min(1, Math.max(0, age / HOP - hops) / AIR);
    return {
      x: START + (hops + air) * LENGTH,
      y: WORLD.ground - Math.sin(air * Math.PI) * 24,
      stretch: Math.sin(air * Math.PI),
      tilt: air > 0 && air < 1 ? (air - 0.5) * 0.55 : 0,
      resting,
    };
  }
}

export function drawEntranceHare(ctx, s) {
  if (s.scene !== 'exterior' || !s.hare.visible) return;
  const { x, y, stretch, tilt, resting } = s.hare.pose,
    fur = '#9a6b3f',
    line = '#4a2f1b',
    twitch = resting ? Math.sin(s.time * 16) * 0.06 : 0;
  ctx.save();
  ctx.fillStyle = `rgba(70, 45, 25, ${0.3 - stretch * 0.15})`;
  ctx.beginPath();
  ctx.ellipse(x, WORLD.ground + 2, 19, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.strokeStyle = line;
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const shape = (color, path) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    path();
    ctx.fill();
    ctx.stroke();
  };
  const oval = (cx, cy, rx, ry, angle, color = fur) =>
    shape(color, () => ctx.ellipse(cx, cy, rx, ry, angle, 0, Math.PI * 2));
  // Legs: folded under the body on the ground, stretched out in the air.
  oval(-12 - stretch * 9, -3 - stretch * 2, 8, 2.6, stretch * 0.5, '#87592f');
  oval(9 + stretch * 8, -4 - stretch * 2, 2.4, 6, -stretch * 1.1, '#87592f');
  oval(-18 - stretch * 2, -11, 4, 3.4, 0, '#f0dfc0');
  oval(-1, -11, 16 + stretch * 3, 8.5 - stretch, -0.12);
  oval(-9 - stretch * 2, -9, 7.5, 7, 0.2, '#a5754a');
  // Long ears, upright while it looks around and folded back by the wind in a hop.
  const back = -0.25 - stretch * 0.75;
  for (const [offset, color] of [
    [-0.18, '#87592f'],
    [0.12, fur],
  ]) {
    ctx.save();
    ctx.translate(12, -22);
    ctx.rotate(back + offset + twitch);
    oval(0, -10, 2.8, 11, 0, color);
    ctx.restore();
  }
  oval(15, -19, 7.5, 5.6, 0.25);
  ctx.fillStyle = '#20140c';
  ctx.beginPath();
  ctx.arc(17, -20.5, 1.4, 0, Math.PI * 2);
  ctx.arc(22, -17.5, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
