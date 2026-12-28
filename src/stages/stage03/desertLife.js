import { polygon } from './egyptAssets.js';

// Small, slow and faint on purpose: the hopping hare is a clue and has to stand out.
const FLOCKS = [
  { x: 330, y: 2168, speed: 11, size: 7, birds: 5 },
  { x: 1180, y: 2108, speed: 8, size: 5, birds: 3 },
];
const SPAN = 2200;
export const duneY = (x, layer = 0) => 2500 + layer * 40 + Math.sin(x * 0.004 + layer * 2) * 28;
// Walks along the far dune from the left until it disappears behind the pyramid.
const CAMEL = { from: -220, start: 470, length: 1100, speed: 6, scale: 0.8 };

export function drawBirds(ctx, time) {
  ctx.save();
  ctx.strokeStyle = '#4a3a3a99';
  ctx.lineCap = 'round';
  for (const flock of FLOCKS)
    for (let i = 0; i < flock.birds; i++) {
      // A loose V behind the first bird.
      const row = Math.ceil(i / 2),
        side = i % 2 ? 1 : -1,
        size = flock.size - row * 0.6;
      const x = ((flock.x + time * flock.speed - row * 24 + 300) % SPAN) - 300,
        y = flock.y + row * side * 11 + Math.sin(time * 0.6 + i) * 3,
        wing = Math.sin(time * 5 + i * 1.7) * size * 0.45;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - size, y - size * 0.35 - wing);
      ctx.quadraticCurveTo(x - size * 0.4, y - size * 0.4 - wing * 0.4, x, y);
      ctx.quadraticCurveTo(
        x + size * 0.4,
        y - size * 0.4 - wing * 0.4,
        x + size,
        y - size * 0.35 - wing,
      );
      ctx.stroke();
    }
  ctx.restore();
}

export function drawCamel(ctx, time) {
  const x = CAMEL.from + ((CAMEL.start + time * CAMEL.speed) % CAMEL.length),
    stride = time * 2.6,
    color = '#8a6547';
  ctx.save();
  ctx.translate(x, duneY(x) + 1);
  ctx.scale(CAMEL.scale, CAMEL.scale);
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [leg, phase] of [
    [-13, 0],
    [-9, Math.PI],
    [10, Math.PI * 0.6],
    [14, Math.PI * 1.6],
  ]) {
    const swing = Math.sin(stride + phase) * 4;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(leg, -22);
    ctx.lineTo(leg + swing * 0.4 + 1, -11);
    ctx.lineTo(leg + swing, 0);
    ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-19, -24);
  ctx.quadraticCurveTo(-18, -34, -9, -34);
  ctx.quadraticCurveTo(-1, -50, 7, -34);
  ctx.quadraticCurveTo(17, -34, 19, -28);
  ctx.quadraticCurveTo(16, -18, 2, -19);
  ctx.quadraticCurveTo(-14, -17, -19, -24);
  ctx.fill();
  const nod = Math.sin(stride) * 0.8;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(15, -28);
  ctx.quadraticCurveTo(25, -22, 27, -42 + nod);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(31, -43 + nod, 6, 3, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-19, -27);
  ctx.lineTo(-22, -16);
  ctx.stroke();
  // A red saddle cloth, just enough to recognise a traveller's camel.
  polygon(
    ctx,
    [
      [-6, -37],
      [6, -37],
      [8, -25],
      [-8, -25],
    ],
    '#9c4a35',
  );
  ctx.restore();
}
