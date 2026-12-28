import { WORLD, ENTRANCE as E } from './foundationLayout.js';
import { gateSounds } from '../../shared/gate/gateAudio.js';
const clamp = (t) => Math.max(0, Math.min(1, t));
const smooth = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const SNAKE_ATTACK_TIME = 1.85;
export class SnakeAmbush {
  age = 0;
  attacked = false;
  constructor(s) {
    this.targets = s.players.map((p) => ({ x: p.x + p.w / 2, y: p.y + p.h * 0.5 }));
    this.exits = Array.from({ length: 3 }, (_, i) => ({
      x: E.gate.x + (E.gate.w * (i + 0.5)) / 3,
      y: WORLD.ground - 6,
    }));
    gateSounds.stone(0.6);
  }
  update(dt, s) {
    this.age += dt;
    if (!this.attacked && this.age >= SNAKE_ATTACK_TIME) {
      this.attacked = true;
      gateSounds.stone(0.15);
      s.say(0, 'Auuuuu! Slangen!');
      for (const p of s.players) s.hurt(p.id, { spikeDeath: true });
    }
  }
  pose(index) {
    const t = this.age - index * 0.065,
      target = this.targets[index % 2],
      origin = this.exits[index % 3],
      direction = target.x >= origin.x ? 1 : -1;
    const emerge = smooth((t - 0.3) / 0.4),
      travel = smooth((t - 0.65) / 0.85),
      strike = smooth((t - 1.5) / 0.25),
      retreat = smooth((this.age - 2.7) / 0.65);
    const head = origin.x + (target.x - direction * 13 - origin.x) * travel;
    return {
      x: head + (origin.x - head) * retreat,
      y:
        WORLD.ground -
        8 +
        (target.y + (index > 1 ? 12 : -3) - (WORLD.ground - 8)) * strike * (1 - retreat),
      direction,
      emerge: emerge * (1 - retreat),
      strike: strike * (1 - retreat),
      visible: emerge > 0 && retreat < 1,
    };
  }
  drawHatch(ctx) {
    const opening = smooth((this.age - 0.05) / 0.55) * (1 - smooth((this.age - 3.1) / 0.6));
    if (opening <= 0) return;
    ctx.save();
    ctx.globalAlpha *= opening;
    for (const exit of this.exits) {
      const x = exit.x - E.gate.w / 6 + 2,
        y = WORLD.ground - 28,
        w = E.gate.w / 3 - 4;
      const depth = ctx.createLinearGradient(0, y, 0, WORLD.ground);
      depth.addColorStop(0, '#26291c');
      depth.addColorStop(1, '#080e09');
      ctx.fillStyle = depth;
      ctx.fillRect(x, y, w, 28);
      ctx.strokeStyle = '#594b2e';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, 28);
      ctx.strokeStyle = '#bd9d59';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + 27);
      ctx.lineTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.stroke();
      if (this.age < 0.8) {
        ctx.fillStyle = '#c1d580';
        ctx.fillRect(exit.x - 5, y + 13, 3, 2);
        ctx.fillRect(exit.x + 3, y + 13, 3, 2);
      }
    }
    ctx.restore();
  }
  drawSnakes(ctx, s) {
    for (let i = 3; i >= 0; i--) {
      const p = this.pose(i);
      if (!p.visible) continue;
      const reduced = s.motion?.matches;
      ctx.save();
      ctx.globalAlpha = p.emerge;
      const body = new Path2D();
      for (let j = 0; j <= 16; j++) {
        const t = j / 16,
          x = p.x - p.direction * t * 88 * p.emerge,
          y =
            p.y +
            (WORLD.ground - 6 - p.y) * Math.sqrt(t) +
            (reduced ? 0 : Math.sin(t * 11 + this.age * 9 + i) * 5 * t);
        if (j === 0) body.moveTo(x, y);
        else body.lineTo(x, y);
      }
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#3c3724';
      ctx.lineWidth = 11;
      ctx.stroke(body);
      ctx.strokeStyle = i % 2 ? '#9c8244' : '#687744';
      ctx.lineWidth = 7;
      ctx.stroke(body);
      ctx.strokeStyle = '#d9c184';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([2, 6]);
      ctx.stroke(body);
      ctx.setLineDash([]);
      ctx.translate(p.x, p.y);
      ctx.scale(p.direction, 1);
      ctx.fillStyle = i % 2 ? '#aa8d4a' : '#7b8b4d';
      ctx.strokeStyle = '#4b4429';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-3, 6);
      ctx.bezierCurveTo(-22, 5, -21, -17, -8, -21);
      ctx.bezierCurveTo(9, -20, 13, -5, 2, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#dfc87c';
      ctx.lineWidth = 1;
      for (const y of [-14, -8, -2]) {
        ctx.beginPath();
        ctx.moveTo(-16, y);
        ctx.lineTo(-2, y + 3);
        ctx.stroke();
      }
      ctx.fillStyle = '#b9a565';
      ctx.beginPath();
      ctx.ellipse(1, -15, 10, 6, 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#201f17';
      ctx.beginPath();
      ctx.arc(4, -17, 1.7, 0, Math.PI * 2);
      ctx.fill();
      if (p.strike > 0.3) {
        ctx.strokeStyle = '#a65337';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(9, -13);
        ctx.lineTo(17, -11);
        ctx.lineTo(21, -13);
        ctx.moveTo(17, -11);
        ctx.lineTo(21, -9);
        ctx.stroke();
        ctx.fillStyle = '#f0e2b9';
        ctx.beginPath();
        ctx.moveTo(7, -12);
        ctx.lineTo(9, -7);
        ctx.lineTo(11, -12);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
