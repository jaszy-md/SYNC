import { polygon } from '../egyptAssets.js';

const clamp = (v) => Math.max(0, Math.min(1, v));
const CLAY = [
  ['#b5673a', '#8a4727', '#d98d5a'],
  ['#a0744a', '#74502f', '#c79a68'],
  ['#8f4f38', '#663425', '#b87157'],
];
// Three shapes: a round pot, a tall jar and one with handles.
function outline(ctx, h, kind) {
  const w = h * 0.36,
    neck = [0.55, 0.42, 0.5][kind] * w,
    belly = [0.45, 0.6, 0.5][kind] * h;
  ctx.beginPath();
  ctx.moveTo(-neck, -h);
  ctx.lineTo(neck, -h);
  ctx.quadraticCurveTo(neck * 0.8, -h * 0.86, neck, -h * 0.8);
  ctx.bezierCurveTo(w * 1.15, -belly * 1.2, w, -h * 0.16, w * 0.5, 0);
  ctx.lineTo(-w * 0.5, 0);
  ctx.bezierCurveTo(-w, -h * 0.16, -w * 1.15, -belly * 1.2, -neck, -h * 0.8);
  ctx.quadraticCurveTo(-neck * 0.8, -h * 0.86, -neck, -h);
  ctx.closePath();
}
function drawPot(ctx, pot) {
  const [base, dark, light] = CLAY[pot.kind],
    h = pot.size,
    w = h * 0.36;
  ctx.save();
  ctx.translate(pot.middle, pot.floor);
  ctx.fillStyle = '#0005';
  ctx.beginPath();
  ctx.ellipse(3, 0, w * 0.9, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  if (pot.kind === 2) {
    ctx.strokeStyle = dark;
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * w * 0.68, -h * 0.72, h * 0.12, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const shade = ctx.createLinearGradient(-w, 0, w, 0);
  shade.addColorStop(0, base);
  shade.addColorStop(0.3, light);
  shade.addColorStop(0.62, base);
  shade.addColorStop(1, dark);
  outline(ctx, h, pot.kind);
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.strokeStyle = '#3c2014';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.clip();
  // Painted band, and one crack from old age.
  ctx.fillStyle = ['#2f6f78', '#a4492f', '#d9b45f'][pot.kind];
  ctx.fillRect(-w, -h * 0.58, w * 2, h * 0.07);
  ctx.fillStyle = '#ecd29a88';
  for (let x = -w; x < w; x += 7) ctx.fillRect(x, -h * 0.47, 4, 2);
  ctx.strokeStyle = '#3c201499';
  ctx.beginPath();
  ctx.moveTo(w * 0.2, -h * 0.4);
  ctx.lineTo(w * 0.45, -h * 0.28);
  ctx.lineTo(w * 0.25, -h * 0.14);
  ctx.stroke();
  ctx.restore();
}
function drawShards(ctx, pot, age) {
  const [base, dark, light] = CLAY[pot.kind],
    fade = 1 - clamp((age - 5) / 1.5);
  if (fade <= 0) return;
  ctx.save();
  ctx.globalAlpha *= fade;
  for (let i = 0; i < 9; i++) {
    const vx = (i - 4) * 34 + ((i * 53 + pot.size) % 23) - 11,
      vy = -120 - ((i * 71) % 130),
      size = 4 + ((i * 5) % 6),
      start = -pot.size * (0.25 + ((i * 3) % 7) / 10);
    const land = (-vy + Math.sqrt(vy * vy - 1800 * (start + 2))) / 900,
      t = Math.min(age, land);
    ctx.save();
    ctx.translate(pot.middle + vx * t, pot.floor + Math.min(-2, start + vy * t + 450 * t * t));
    ctx.rotate(i + t * (i % 2 ? 9 : -7));
    polygon(
      ctx,
      [
        [-size, -size * 0.5],
        [size * 0.7, -size * 0.7],
        [size, size * 0.4],
        [-size * 0.4, size * 0.6],
      ],
      [base, dark, light][i % 3],
      '#3c2014',
    );
    ctx.restore();
  }
  // A short puff of old dust.
  const puff = clamp(1 - age / 0.7);
  ctx.fillStyle = `rgba(226, 196, 145, ${puff * 0.4})`;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(
      pot.middle + (i - 2) * 12 * (1 + age),
      pot.floor - 12 - age * 24 - (i % 2) * 8,
      9 + age * 16,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();
}
function drawSmallNote(ctx, s) {
  const { note, read } = s.tomb.pots,
    x = note.x + note.w / 2,
    y = note.y + note.h / 2,
    pulse = read || s.motion?.matches ? 0 : (Math.sin((s.time - note.at) * 4.5) + 1) / 2;
  ctx.save();
  ctx.translate(x, y);
  if (!read) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
    glow.addColorStop(0, `rgba(255, 232, 110, ${0.35 + pulse * 0.45})`);
    glow.addColorStop(1, 'rgba(255, 232, 110, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-46, -46, 92, 92);
  }
  ctx.rotate(-0.12);
  ctx.scale(1 + pulse * 0.16, 1 + pulse * 0.16);
  polygon(
    ctx,
    [
      [-13, -12],
      [13, -12],
      [13, 6],
      [6, 13],
      [-13, 13],
    ],
    '#efd65a',
    '#8d7426',
  );
  polygon(
    ctx,
    [
      [13, 6],
      [5, 5],
      [6, 13],
    ],
    '#c9a93c',
    '#8d7426',
  );
  ctx.fillStyle = '#b7922f66';
  ctx.fillRect(-13, -12, 26, 5);
  ctx.strokeStyle = '#4b4636';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-8, -3 + i * 5);
    ctx.quadraticCurveTo(-2, -5 + i * 5, i === 2 ? 1 : 8, -3 + i * 5);
    ctx.stroke();
  }
  ctx.restore();
}
function drawRoach(ctx, s, roach) {
  const { pots } = s.tomb,
    x = pots.roachX(roach, s.time),
    moving = Math.abs(pots.roachX(roach, s.time + 0.03) - x) > 1,
    leg = moving ? Math.sin(s.time * 60) * 2.5 : 0,
    peek = clamp((s.time - roach.at) / 0.4);
  ctx.save();
  ctx.translate(x, roach.y - 5 * peek);
  ctx.scale(roach.dir * peek, peek);
  ctx.strokeStyle = '#2b160c';
  ctx.lineWidth = 1.5;
  for (const [i, lx] of [-6, 0, 6].entries()) {
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx + (i % 2 ? leg : -leg) - 3, 6);
    ctx.stroke();
  }
  const feel = Math.sin(s.time * 9) * 2;
  ctx.beginPath();
  ctx.moveTo(11, -2);
  ctx.quadraticCurveTo(17, -10, 24, -8 + feel);
  ctx.moveTo(11, -1);
  ctx.quadraticCurveTo(18, -5, 25, -2 - feel);
  ctx.stroke();
  ctx.fillStyle = '#5a2d14';
  ctx.beginPath();
  ctx.ellipse(0, -1, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8b4a22';
  ctx.beginPath();
  ctx.ellipse(-2, -2.5, 9, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b160c';
  ctx.beginPath();
  ctx.arc(11, -1, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
export function drawPots(ctx, s, area) {
  const { pots } = s.tomb;
  for (const pot of pots.all) {
    if (pot.area !== area) continue;
    if (pot.brokenAt === null) drawPot(ctx, pot);
    else drawShards(ctx, pot, s.time - pot.brokenAt);
  }
  if (pots.note?.area === area) drawSmallNote(ctx, s);
}
export function drawRoaches(ctx, s) {
  for (const roach of s.tomb.pots.roaches)
    if (roach.y === s.tomb.floor && s.time - roach.at < 9) drawRoach(ctx, s, roach);
}

function wrap(ctx, text, width) {
  const lines = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (let word of paragraph.split(' ')) {
      // A word that is longer than the note itself is cut.
      while (ctx.measureText(word).width > width) {
        let n = word.length;
        while (n > 1 && ctx.measureText(word.slice(0, n)).width > width) n--;
        if (line) lines.push(line);
        line = '';
        lines.push(word.slice(0, n));
        word = word.slice(n);
      }
      const next = line ? line + ' ' + word : word;
      if (line && ctx.measureText(next).width > width) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
  }
  return lines;
}
const HAND = '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
// The opened note, over the whole screen. Text that does not fit gets a smaller letter.
export function drawOpenNote(ctx, s) {
  const { pots } = s.tomb;
  if (!pots.open) return;
  ctx.save();
  ctx.fillStyle = '#0b0906b8';
  ctx.fillRect(0, 0, 1200, 660);
  ctx.translate(600, 335);
  ctx.rotate(-0.035);
  ctx.shadowColor = '#000a';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 12;
  const paper = ctx.createLinearGradient(-190, -190, 190, 190);
  paper.addColorStop(0, '#f0d95f');
  paper.addColorStop(0.55, '#e6c94c');
  paper.addColorStop(1, '#c9a43a');
  polygon(
    ctx,
    [
      [-190, -190],
      [190, -186],
      [187, 128],
      [130, 190],
      [-186, 188],
    ],
    paper,
  );
  ctx.shadowColor = 'transparent';
  // Old age: a darker glue strip, a coffee ring, stains and folds.
  ctx.fillStyle = '#9a771f3d';
  ctx.fillRect(-190, -188, 379, 44);
  ctx.strokeStyle = '#7a4b1a38';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(98, 74, 56, 0.4, 5.9);
  ctx.stroke();
  ctx.fillStyle = '#7a4b1a22';
  for (const [x, y, r] of [
    [-150, 150, 22],
    [-166, 60, 9],
    [150, -110, 13],
    [-60, 168, 8],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#8d6a1c40';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-189, 12);
  ctx.lineTo(188, 4);
  ctx.moveTo(-22, -188);
  ctx.lineTo(-12, 189);
  ctx.stroke();
  polygon(
    ctx,
    [
      [187, 128],
      [122, 124],
      [130, 190],
    ],
    '#b18d2e',
    '#8d6a1c',
  );
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#3a3222';
  ctx.font = `700 22px ${HAND}`;
  ctx.fillText(pots.hint.titel.slice(0, 26), -160, -108);
  let size = 21,
    lines;
  do {
    ctx.font = `${size}px ${HAND}`;
    lines = wrap(ctx, pots.hint.hint, 312);
    size--;
  } while (lines.length * (size + 1) * 1.5 > 222 && size > 9);
  lines.forEach((line, i) => ctx.fillText(line, -160, -70 + i * (size + 1) * 1.5));
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4dfac';
  ctx.font = '600 14px Georgia, serif';
  ctx.fillText('Klik of druk op de interactieknop om verder te spelen', 600, 610);
  ctx.restore();
}
