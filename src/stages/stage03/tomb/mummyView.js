import { CHAMBER as C } from './tombLayout.js';
import { HITS_PER_ROUND, MAX_HEALTH, MUMMY, ROUNDS, STAGGER, TIMES } from './mummyBoss.js';
import { TOMB_IMAGES, drawTombImage, tombTexture, tombWidth } from './tombImages.js';

const smooth = (t) => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};
// The two supplied poses become a walk by swinging the legs of the side pose from the hip.
// Points are pixels in the original mummy-side.png.
const SIDE = {
  anchor: 455,
  rear: {
    hip: [380, 730],
    shape: [
      [235, 690],
      [440, 690],
      [432, 940],
      [400, 1040],
      [345, 1180],
      [345, 1340],
      [100, 1340],
      [100, 1160],
      [215, 990],
      [235, 950],
    ],
  },
  front: {
    hip: [570, 760],
    shape: [
      [520, 690],
      [600, 700],
      [700, 880],
      [700, 1000],
      [672, 1180],
      [745, 1240],
      [745, 1340],
      [480, 1340],
      [495, 1200],
      [540, 1020],
      [565, 940],
      [528, 890],
    ],
  },
  body: [
    [100, 0],
    [1020, 0],
    [1020, 830],
    [640, 830],
    [560, 735],
    [545, 890],
    [508, 960],
    [482, 1095],
    [432, 990],
    [428, 740],
    [290, 735],
    [100, 735],
  ],
};

function part(ctx, texture, shape) {
  const { x, y, w, h } = TOMB_IMAGES.mummySide;
  ctx.beginPath();
  shape.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(texture, x, y, w, h);
}
function leg(ctx, texture, { hip, shape }, angle, lift) {
  ctx.save();
  ctx.translate(hip[0], hip[1] - lift);
  ctx.rotate(angle);
  ctx.translate(-hip[0], -hip[1]);
  part(ctx, texture, shape);
  ctx.restore();
}
function drawSide(ctx, boss, time, reduced) {
  const texture = tombTexture('mummySide');
  if (!texture) return;
  const { y, h } = TOMB_IMAGES.mummySide,
    scale = MUMMY.height / h;
  const staggered = boss.staggered(time),
    walking = boss.state === 'walk' && !staggered,
    stride = walking ? Math.sin(boss.walked / 13) : 0;
  let lean = walking && !reduced ? Math.sin(boss.walked / 13 + 1) * 0.025 : 0;
  if (staggered) {
    const t = (time - boss.staggerAt) / STAGGER.time;
    lean = -0.2 * Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5) * (1 - smooth((t - 0.6) / 0.4));
  }
  if (boss.state === 'windUp') lean = -0.12 * smooth(boss.t / TIMES.windUp);
  // Dazed after a landing on his head: pressed down, bent over and swaying.
  const dazed = boss.state === 'open' ? smooth(boss.t / 0.18) * (1 - recovery(boss)) : 0;
  // Only his upper body bends; the legs stay upright on the floor.
  const bend = dazed * (0.3 + (reduced ? 0 : Math.sin(boss.t * 3.4) * 0.09));
  lean += bend;
  const press = dazed * (0.13 + (reduced ? 0 : 0.16 * Math.exp(-boss.t * 7)));
  if (boss.state === 'roar') lean = 0.1 + (reduced ? 0 : Math.sin(boss.t * 40) * 0.02);
  if (boss.state === 'defeat') lean = -1.35 * smooth(boss.t / 0.9);
  ctx.save();
  ctx.translate(boss.x, C.floor);
  ctx.scale(boss.facing, 1);
  ctx.rotate(lean);
  // While he steps out he turns from the front to the side on the spot.
  if (boss.state === 'step') ctx.scale(turnOf(boss).side, 1);
  ctx.scale(scale * (1 + press * 0.5), scale * (1 - press));
  ctx.translate(-SIDE.anchor, -(y + h));
  if (time - boss.hitAt < 0.12) ctx.filter = 'brightness(1.9)';
  else if (dazed > 0.5) ctx.filter = 'saturate(0.45) brightness(0.8)';
  leg(ctx, texture, SIDE.rear, stride * 0.17 - bend, Math.max(0, -stride) * 16);
  leg(ctx, texture, SIDE.front, -stride * 0.17 - bend, Math.max(0, stride) * 16);
  ctx.save();
  part(ctx, texture, SIDE.body);
  ctx.restore();
  ctx.filter = 'none';
  if (boss.state === 'open') openChest(ctx, boss, reduced);
  if (boss.state === 'windUp' || boss.state === 'roar') {
    const glow = ctx.createRadialGradient(755, 172, 4, 755, 172, 150);
    glow.addColorStop(0, '#fff0a8');
    glow.addColorStop(0.3, '#ff9b2f99');
    glow.addColorStop(1, '#ff7b1f00');
    ctx.fillStyle = glow;
    ctx.fillRect(600, 20, 310, 310);
  }
  ctx.restore();
}
// The last part of the daze: he shakes himself awake.
const recovery = (boss) => smooth((boss.t - ROUNDS[boss.round].open + 0.5) / 0.5);
// Front view, then side view; each is narrow at the moment they swap.
function turnOf(boss) {
  const t = boss.t / TIMES.step;
  return {
    front: 1 - smooth((t - 0.45) / 0.25) * 0.85,
    side: 0.15 + smooth((t - 0.7) / 0.25) * 0.85,
    showFront: t < 0.7,
  };
}
function drawDaze(ctx, boss, reduced) {
  if (boss.state !== 'open') return;
  const strength = smooth(boss.t / 0.2) * (1 - recovery(boss)),
    x = boss.x + boss.facing * 52,
    y = C.floor - 126;
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + (reduced ? 0 : boss.t * 4.2),
      depth = Math.sin(a);
    ctx.globalAlpha = strength * (0.7 + depth * 0.3);
    ctx.fillStyle = '#ffe27a';
    ctx.strokeStyle = '#7a4a12';
    ctx.lineWidth = 1.5;
    star(ctx, x + Math.cos(a) * 36, y + depth * 10, 7 + depth * 1.8);
  }
  // Dust from the blow itself.
  const blow = boss.t / 0.45;
  if (blow < 1 && !reduced) {
    ctx.globalAlpha = (1 - blow) * 0.8;
    ctx.strokeStyle = '#ffe9b0';
    ctx.lineWidth = 4 * (1 - blow) + 1;
    ctx.beginPath();
    ctx.ellipse(boss.x, C.floor - 3, 40 + blow * 75, 6 + blow * 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2,
      radius = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}
// Loose wrappings around a burning heart: this is the moment to shoot.
function openChest(ctx, boss, reduced) {
  const beat = reduced ? 1 : 0.85 + Math.sin(boss.t * 10) * 0.15;
  const glow = ctx.createRadialGradient(545, 430, 8, 545, 430, 230 * beat);
  glow.addColorStop(0, '#fffbd6');
  glow.addColorStop(0.25, '#ffd257e0');
  glow.addColorStop(1, '#ff9a1f00');
  ctx.fillStyle = glow;
  ctx.fillRect(300, 190, 490, 490);
  ctx.strokeStyle = '#d9b67c';
  ctx.lineWidth = 24;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const wave = reduced ? 0 : Math.sin(boss.t * 6 + i) * 28;
    ctx.beginPath();
    ctx.moveTo(430 + i * 14, 330 + i * 70);
    ctx.quadraticCurveTo(300 + wave, 350 + i * 80, 215 - wave, 430 + i * 85);
    ctx.stroke();
  }
}
function dust(ctx, boss, reduced) {
  if (reduced) return;
  const age = boss.t;
  for (let i = 0; i < 46; i++) {
    const t = (age - (i % 9) * 0.09) / 1.5;
    if (t <= 0 || t >= 1) continue;
    ctx.globalAlpha = (1 - t) * 0.7;
    ctx.fillStyle = i % 3 ? '#cfae78' : '#f3dda6';
    const x = boss.x - boss.facing * ((i * 37) % 120) + Math.sin(i * 2.3) * 24 * t;
    ctx.beginPath();
    ctx.arc(x, C.floor - 8 - ((i * 13) % 34) - t * (40 + (i % 5) * 16), 2 + (i % 4) + t * 5, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawCoffin(ctx, tomb) {
  const { h } = C.coffin,
    boss = tomb.boss,
    w = tombWidth('coffin', h);
  // After the riddle the coffin grinds aside and frees the passage behind it.
  const away = tomb.chest.solved ? smooth((tomb.chest.t - 0.3) / 1.1) : 0;
  const x = C.coffin.x - away * 112,
    { bottom } = C.coffin;
  drawTombImage(ctx, 'coffin', x - w / 2, bottom - h, w, h);
  // He already stands on the floor he will walk on; only the light on him changes.
  const inside = boss.state === 'sealed' || boss.state === 'lid';
  if (inside || (boss.state === 'step' && turnOf(boss).showFront)) {
    const lit = inside ? 0 : smooth(boss.t / TIMES.step / 0.45),
      height = MUMMY.height,
      mw = tombWidth('mummyFront', height) * (inside ? 1 : turnOf(boss).front);
    ctx.save();
    ctx.filter = `brightness(${0.4 + 0.6 * lit})`;
    drawTombImage(ctx, 'mummyFront', boss.x - mw / 2, C.floor - height, mw, height);
    ctx.restore();
  }
  // The lid slides aside and stays leaning against the wall of the niche.
  const slide = smooth(boss.lid),
    shake = boss.state === 'lid' && boss.t < 0.5 ? Math.sin(boss.t * 70) * 1.5 : 0;
  ctx.save();
  ctx.translate(C.coffin.x + slide * 92 + away * 34 + shake, bottom);
  ctx.rotate(slide * 0.07);
  const lw = tombWidth('lid', h);
  ctx.shadowColor = '#0009';
  ctx.shadowBlur = 8;
  drawTombImage(ctx, 'lid', -lw / 2, -h, lw, h);
  ctx.restore();
}
export function drawMummy(ctx, s) {
  const { boss } = s.tomb,
    reduced = !!s.motion?.matches;
  drawCoffin(ctx, s.tomb);
  if (boss.gone || boss.state === 'sealed' || boss.state === 'lid') return;
  ctx.save();
  if (boss.state === 'defeat') ctx.globalAlpha = 1 - smooth((boss.t - 0.8) / 1.1);
  ctx.fillStyle = '#0006';
  ctx.beginPath();
  ctx.ellipse(boss.x, C.floor + 2, 42, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (boss.state !== 'step' || !turnOf(boss).showFront) drawSide(ctx, boss, s.time, reduced);
  ctx.restore();
  drawDaze(ctx, boss, reduced);
  if (boss.state === 'defeat') dust(ctx, boss, reduced);
}
// Drawn over the players: flying wrappings and shots that bounce off.
export function drawMummyEffects(ctx, s) {
  const { boss } = s.tomb;
  for (const w of boss.wraps) {
    ctx.save();
    ctx.translate(w.x + w.w / 2, w.y + w.h / 2);
    ctx.rotate(Math.atan2(w.vy, w.vx));
    ctx.lineCap = 'round';
    for (const [color, width] of [
      ['#6d5230', 9],
      ['#dcbb82', 6],
    ]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      for (let i = 0; i <= 6; i++) ctx.lineTo(4 - i * 8, Math.sin(w.life * 22 + i) * (2 + i * 0.7));
      ctx.stroke();
    }
    ctx.restore();
  }
  const age = s.time - boss.blockAt;
  if (age < 0.3 && boss.fighting) {
    ctx.save();
    ctx.globalAlpha = 1 - age / 0.3;
    ctx.strokeStyle = '#f7e0ad';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(boss.x, C.floor - 74, 40 + age * 60, 72 + age * 40, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
// Same line, height and pips as the players' health.
export function drawMummyHealth(ctx, boss) {
  if (!boss.fighting && boss.state !== 'defeat') return;
  const pip = 22,
    w = 36 + MAX_HEALTH * (pip + 4) + 14,
    x = 1182 - w;
  ctx.save();
  if (boss.state === 'defeat') ctx.globalAlpha = Math.max(0, 1 - boss.t / TIMES.defeat);
  ctx.fillStyle = '#0b1725e6';
  ctx.fillRect(x, 14, w, 30);
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(x + 5, 17, 24, 24);
  const texture = tombTexture('mummyFront');
  if (texture) {
    const crop = texture.width * 0.62;
    ctx.drawImage(texture, texture.width * 0.24, 0, crop, crop, x + 6, 18, 22, 22);
  }
  ctx.strokeStyle = '#d5a04c';
  ctx.strokeRect(x + 5.5, 17.5, 23, 23);
  for (let i = 0; i < MAX_HEALTH; i++) {
    ctx.fillStyle = i < boss.health ? (boss.state === 'open' ? '#ffd257' : '#e0784f') : '#33434e';
    ctx.fillRect(x + 36 + i * (pip + 4) + Math.floor(i / HITS_PER_ROUND) * 5, 22, pip, 14);
  }
  ctx.restore();
}
