import { CHAMBER as C } from './tombLayout.js';

const EDGE = [
  [0, 9],
  [16, 1],
  [58, 4],
  [96, 0],
  [143, 5],
  [190, 1],
  [238, 3],
  [256, 14],
  [252, 44],
  [256, 71],
  [243, 90],
  [196, 87],
  [150, 92],
  [104, 88],
  [55, 91],
  [13, 87],
  [0, 66],
  [4, 38],
];
const CRACKS = [
  [
    [58, 4],
    [50, 20],
    [59, 33],
    [47, 47],
    [52, 58],
  ],
  [
    [196, 87],
    [203, 72],
    [195, 62],
    [207, 49],
  ],
  [
    [252, 44],
    [237, 39],
    [229, 27],
  ],
];
const noise = (i) => {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
function trace(ctx, points, close) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  if (close) ctx.closePath();
}
// An open hand with the gem socket of the gauntlet in the palm, around (0, 0).
function handPath(ctx) {
  ctx.beginPath();
  for (const [x, top, h] of [
    [-19, -28, 32],
    [-8, -35, 38],
    [3, -33, 36],
    [14, -25, 28],
  ])
    ctx.roundRect(x - 4.5, top, 9, h, 4.5);
  ctx.roundRect(-24, -4, 43, 31, 9);
  ctx.moveTo(18, 14);
  ctx.quadraticCurveTo(33, 5, 34, -7);
  ctx.quadraticCurveTo(27, -14, 23, -5);
  ctx.lineTo(16, 4);
  ctx.closePath();
  ctx.roundRect(-20, 30, 35, 6, 3);
}
let slab;
// Painted once: rough rock with a worn border of signs and the print cut deep into it.
function paintSlab(assets) {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width: 512, height: 188 });
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  trace(ctx, EDGE, true);
  ctx.save();
  ctx.clip();
  const rock = ctx.createLinearGradient(0, 0, 0, 92);
  rock.addColorStop(0, '#b57a42');
  rock.addColorStop(0.5, '#8d5629');
  rock.addColorStop(1, '#5a3216');
  ctx.fillStyle = rock;
  ctx.fillRect(0, 0, 256, 94);
  // Broad blotches first, then grains and pits.
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = i % 2 ? '#3b1f0c1f' : '#e6aa6a1c';
    ctx.beginPath();
    ctx.ellipse(
      noise(i) * 256,
      noise(i + 40) * 92,
      12 + noise(i + 80) * 28,
      5 + noise(i + 120) * 11,
      noise(i) * 3,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  for (let i = 0; i < 420; i++) {
    const x = noise(i + 200) * 256,
      y = noise(i + 700) * 92,
      r = 0.4 + noise(i + 1200) * 1.3;
    ctx.fillStyle = i % 3 ? '#2d160840' : '#f0c08a38';
    ctx.fillRect(x, y, r * 1.6, r);
  }
  // Light catches the top edge, the bottom falls away.
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#eab77866';
  ctx.save();
  ctx.translate(0, 2);
  trace(ctx, EDGE.slice(0, 8), false);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#1f0f0688';
  trace(ctx, EDGE.slice(8), false);
  ctx.stroke();
  const signs = ['ankh', 'eye', 'wave', 'sun', 'scarab', 'ankh'];
  signs.forEach((sign, i) => {
    const x = [24, 52, 82, 174, 204, 232][i];
    assets.glyph(ctx, x + 1, 48, sign, '#e3ab6b66', 20);
    assets.glyph(ctx, x, 46.5, sign, '#3a1d0bb0', 20);
  });
  for (const crack of CRACKS) {
    ctx.save();
    ctx.translate(1, 1);
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#eab77866';
    trace(ctx, crack, false);
    ctx.stroke();
    ctx.restore();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#231006d0';
    trace(ctx, crack, false);
    ctx.stroke();
  }
  // The imprint: lit lower lip, dark hollow, shadow under the upper lip.
  ctx.save();
  ctx.translate(128, 47);
  ctx.save();
  ctx.translate(1.2, 1.8);
  handPath(ctx);
  ctx.fillStyle = '#e8b47a';
  ctx.fill();
  ctx.restore();
  handPath(ctx);
  ctx.fillStyle = '#3a1d0c';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.translate(1.5, 3.5);
  handPath(ctx);
  ctx.fillStyle = '#5b3217';
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#1d0d05';
  ctx.beginPath();
  ctx.moveTo(-2.5, 3);
  ctx.lineTo(5, 11);
  ctx.lineTo(-2.5, 19);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#24110690';
  trace(ctx, EDGE, true);
  ctx.stroke();
  return canvas;
}
// `awake` 0..1: the gauntlet is near, so the old print answers in its own light.
export function drawHangingStone(ctx, s, i, lift, held, awake) {
  const r = C.plates[i],
    x = r.x - 8,
    y = r.y - 7 - lift * (r.h + 10);
  slab ??= paintSlab(s.assets);
  ctx.save();
  if (held) {
    ctx.shadowColor = '#4ff0dc';
    ctx.shadowBlur = 26;
  } else {
    ctx.shadowColor = '#000b';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 5;
  }
  // The second one is turned around, so they are not each other's copy.
  ctx.translate(x + 128, y + 47);
  ctx.scale(i % 2 ? -1.05 : 1.05, 1.07);
  ctx.drawImage(slab, -128, -47, 256, 94);
  ctx.shadowColor = 'transparent';
  if (awake) {
    const breathe = s.motion?.matches || held ? 1 : 0.7 + Math.sin(s.time * 3.4) * 0.3;
    ctx.globalAlpha *= awake * breathe;
    ctx.shadowColor = '#4ff0dc';
    ctx.shadowBlur = held ? 18 : 9;
    handPath(ctx);
    ctx.lineWidth = held ? 4.4 : 3;
    ctx.strokeStyle = '#86fff0';
    ctx.stroke();
    // Only the outline shines: the hollow stays dark, with light in the gem socket.
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = held ? '#1f7f78' : '#3a2412';
    ctx.fill();
    ctx.fillStyle = '#4ff0dc';
    ctx.beginPath();
    ctx.moveTo(-2.5, 4);
    ctx.lineTo(4, 11);
    ctx.lineTo(-2.5, 18);
    ctx.lineTo(-9, 11);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  if (!held) return;
  // Loose sand trickles from the joint while it hangs.
  ctx.fillStyle = '#e5b87c';
  for (let n = 0; n < 12; n++) {
    const drop = (s.time * 1.1 + n * 0.29) % 1;
    ctx.globalAlpha = 1 - drop;
    ctx.fillRect(x + 12 + ((n * 71) % 232), y + 92 + drop * 60, 2, 4);
  }
  ctx.globalAlpha = 1;
}
