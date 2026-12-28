import { CROWN, INTERIOR, outerHalfWidth } from './foundationLayout.js';
import { PYRAMID_DIM } from './pyramidPalette.js';

import { TOMB_LAMPS } from './tomb/tombLayout.js';

export const BRAZIERS = [
  { x: 980, y: 2440 },
  { x: 1150, y: 2420 },
  { x: 1450, y: 2400 },
  { x: 1700, y: 2290 },
  ...TOMB_LAMPS,
];
export class PyramidAtmosphere {
  constructor() {
    this.lights = BRAZIERS.map(() => ({ lit: false, strength: 0 }));
  }
  update(dt, stage) {
    if (stage.scene !== 'interior') return;
    this.lights.forEach((light, i) => {
      const b = BRAZIERS[i];
      if (
        stage.players.some(
          (p) => Math.abs(p.x + p.w / 2 - b.x) < 105 && Math.abs(p.y + p.h / 2 - (b.y + 100)) < 185,
        )
      )
        light.lit = true;
      if (light.lit) light.strength = Math.min(1, light.strength + dt * 1.8);
    });
  }
}
export function drawPyramidAtmosphere(ctx, stage) {
  if (stage.scene !== 'interior') return;
  const bottom = stage.camera.y + 330;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(INTERIOR.center, CROWN.tip);
  ctx.lineTo(INTERIOR.center - outerHalfWidth(bottom), bottom);
  ctx.lineTo(INTERIOR.center + outerHalfWidth(bottom), bottom);
  ctx.closePath();
  ctx.clip();
  // The hidden chamber brings its own torchlight.
  ctx.save();
  ctx.globalAlpha = stage.tomb?.dim ?? 1;
  ctx.fillStyle = PYRAMID_DIM;
  const top = stage.camera.y - 330;
  ctx.fillRect(stage.camera.x - 600, top, 1200, Math.max(0, bottom - top));
  ctx.restore();
  BRAZIERS.forEach((b, i) => {
    const light = stage.atmosphere.lights[i];
    if (light.strength > 0) {
      ctx.save();
      ctx.globalAlpha = light.strength;
      const glow = ctx.createRadialGradient(b.x, b.y, 3, b.x, b.y, 240);
      glow.addColorStop(0, '#ffd48c66');
      glow.addColorStop(0.35, '#ee9f4935');
      glow.addColorStop(1, '#e99d4700');
      ctx.fillStyle = glow;
      ctx.fillRect(b.x - 240, b.y - 240, 480, 480);
      stage.assets.torch(ctx, b.x, b.y, stage.motion?.matches ? 0 : stage.time);
      ctx.restore();
    }
    // Wall bracket and iron fire basket remain visible before ignition.
    ctx.fillStyle = '#252422';
    ctx.fillRect(b.x - 5, b.y + 6, 10, 34);
    ctx.strokeStyle = '#857553';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x - 19, b.y + 1);
    ctx.lineTo(b.x - 12, b.y + 20);
    ctx.lineTo(b.x + 12, b.y + 20);
    ctx.lineTo(b.x + 19, b.y + 1);
    ctx.closePath();
    ctx.stroke();
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(b.x + dx, b.y + 2);
      ctx.lineTo(b.x + dx * 0.7, b.y + 19);
      ctx.stroke();
    }
  });
  ctx.restore();
}
