import { benchFrame } from '../crafting/craftingConfig.js';
import { drawDecorativeFrame } from '../crafting/craftingChrome.js';
import { CRAFT_UI } from '../crafting/visualConfig.js';
import { AGILITY, STRENGTH } from '../powers/ancientEnergy.js';
import { PATH_LENGTH, pointAt, UNCLOG } from './unclogTask.js';

const METAL = '#425a62';
const METAL_DARK = '#182c34';
const METAL_LIGHT = '#aec4b6';
const BLUE = '#5fdcff';
const GOLD = '#ffb347';
const MOSS = ['#4f7a3a', '#6f9a48', '#3b5d2e'];
const PIPE = 46;
const PUMP = { x: 130, y: 200 };
const GAUGE = { x: 230, y: 270, r: 30 };

function label(ctx, text, x, y, color, align = 'center') {
  ctx.save();
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0b1416cc';
  const w = ctx.measureText?.(text)?.width ?? text.length * 9;
  const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.fillRect(left - 6, y - 11, w + 12, 22);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawPipe(ctx, task, reduced) {
  const { path } = UNCLOG;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const [width, color] of [
    [PIPE + 10, METAL_DARK],
    [PIPE + 4, METAL],
    [PIPE - 6, '#0d1a1c'],
  ]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
  // Flanges with moss, like the overgrown facility outside.
  path.slice(1, -1).forEach(([x, y], i) => {
    ctx.fillStyle = METAL_LIGHT;
    ctx.fillRect(x - PIPE / 2 - 5, y - PIPE / 2 - 5, PIPE + 10, 6);
    ctx.fillStyle = MOSS[i % 3];
    ctx.fillRect(x - PIPE / 2, y - PIPE / 2 - 8, 22, 4);
  });
  // Air that already flows up to the next clog.
  const reach = task.blocker ? task.blocker.s : PATH_LENGTH;
  if (task.pressure > 0.05 && !reduced) {
    ctx.fillStyle = task.inGreen ? '#bfffe6' : '#8fb7b0';
    for (let i = 0; i < 16; i++) {
      const s = (task.age * 160 + i * 70) % reach || 0;
      const p = pointAt(s);
      ctx.globalAlpha = task.pressure;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
  }
  ctx.restore();
  // Hatch (start) and outlet toward the wind temple (end).
  const [hx, hy] = path[0];
  ctx.fillStyle = '#b8862f';
  ctx.fillRect(hx - 30, hy - 26, 8, 52);
  const [ex, ey] = path.at(-1);
  ctx.fillStyle = METAL_LIGHT;
  ctx.fillRect(ex + 20, ey - 30, 10, 60);
  label(ctx, 'NAAR DE TEMPEL', ex - 40, ey + 52, '#d8f3ea');
}

function drawClog(ctx, clog, task, time) {
  if (clog.cleared) return;
  const p = pointAt(clog.s);
  const shake = clog.progress > 0 ? Math.sin(time * 50) * clog.progress * 3 : 0;
  ctx.save();
  ctx.translate(p.x + shake, p.y);
  if (clog.kind === 'roots') {
    ctx.strokeStyle = '#7a5532';
    ctx.lineWidth = 4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 6, -18);
      ctx.quadraticCurveTo(i * 9, 0, i * 4, 18);
      ctx.stroke();
    }
  } else if (clog.kind === 'mud') {
    ctx.fillStyle = '#5a4128';
    ctx.fillRect(-14, -18, 28, 36);
    ctx.fillStyle = MOSS[1];
    for (let i = 0; i < 5; i++) ctx.fillRect(-12 + i * 5, -16 + (i % 2) * 20, 6, 4);
  } else {
    ctx.rotate(0.5 - clog.progress * 0.5);
    ctx.fillStyle = '#8a4b2a';
    ctx.fillRect(-4, -19, 8, 38);
    ctx.fillStyle = '#5c2f1a';
    ctx.fillRect(-6, -4, 12, 8);
  }
  ctx.restore();
  // Loosening progress ring.
  if (clog.progress > 0) {
    ctx.save();
    ctx.strokeStyle = BLUE;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 40, 12, -Math.PI / 2, -Math.PI / 2 + clog.progress * Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawCrawler(ctx, task) {
  const p = pointAt(task.crawler);
  ctx.save();
  ctx.translate(p.x, p.y + 8);
  ctx.scale(task.facing, 1);
  ctx.fillStyle = BLUE;
  ctx.shadowColor = BLUE;
  ctx.shadowBlur = 8;
  ctx.fillRect(-9, -8, 16, 9);
  ctx.beginPath();
  ctx.arc(10, -6, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPump(ctx, task) {
  const stroke = Math.max(0, 1 - (task.age - task.pumpAt) / 0.25);
  const { x, y } = PUMP;
  ctx.save();
  ctx.fillStyle = METAL_DARK;
  ctx.fillRect(x - 26, y + 20, 52, 70);
  ctx.fillStyle = METAL;
  ctx.fillRect(x - 22, y + 24, 44, 62);
  ctx.fillStyle = METAL_LIGHT;
  ctx.fillRect(x - 4, y - 20 + stroke * 22, 8, 46);
  ctx.fillStyle = '#b8862f';
  ctx.fillRect(x - 36, y - 26 + stroke * 22, 72, 10);
  ctx.fillStyle = MOSS[0];
  ctx.fillRect(x - 26, y + 18, 30, 4);
  ctx.restore();
}

function drawGauge(ctx, task) {
  const { x, y, r } = GAUGE;
  const [low, high] = UNCLOG.green;
  const angleOf = (v) => Math.PI + v * Math.PI;
  ctx.save();
  ctx.fillStyle = METAL_DARK;
  ctx.beginPath();
  ctx.arc(x, y, r + 6, Math.PI, 0);
  ctx.fill();
  ctx.lineWidth = 8;
  for (const [from, to, color] of [
    [0, low, '#5b6e6c'],
    [low, high, '#5fd17a'],
    [high, 1, '#e0584a'],
  ]) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r - 4, angleOf(from), angleOf(to));
    ctx.stroke();
  }
  const a = angleOf(Math.min(1, task.pressure));
  ctx.strokeStyle = '#f5e1b5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2));
  ctx.stroke();
  ctx.restore();
}

export function drawUnclog(ctx, task, world, bindings = [], reduced = false) {
  if (!task.visible) return;
  const frame = benchFrame(world);
  const time = reduced ? 0 : task.age;
  ctx.save();
  ctx.fillStyle = '#071b1c99';
  ctx.fillRect(0, 0, world.width, world.height);
  ctx.translate(frame.x, frame.y);
  ctx.scale(frame.scale, frame.scale);
  ctx.fillStyle = '#122220';
  ctx.fillRect(0, 0, 960, 480);
  // Faint jungle and facility wall behind the cutaway.
  ctx.fillStyle = '#1b2f2b';
  for (let i = 0; i < 12; i++) ctx.fillRect(i * 84, 0, 40, 480);
  drawPipe(ctx, task, reduced);
  task.clogs.forEach((clog) => drawClog(ctx, clog, task, time));
  for (const piece of task.debris) {
    const t = task.age - piece.at;
    ctx.globalAlpha = Math.max(0, 1 - t / 1.2);
    ctx.fillStyle = piece.kind === 'mud' ? '#5a4128' : '#7a5532';
    ctx.fillRect(piece.x + piece.vx * t, piece.y + piece.vy * t + 60 * t * t, 5, 4);
  }
  ctx.globalAlpha = 1;
  drawCrawler(ctx, task);
  drawPump(ctx, task);
  drawGauge(ctx, task);
  // Role labels with each player's own button.
  const button = (id) => bindings[id]?.label ?? 'interactie';
  label(ctx, `P2  ${button(STRENGTH)}: pompen`, PUMP.x + 40, 140, GOLD);
  const crawler = pointAt(task.crawler);
  const blocker = task.blocker;
  const atClog = blocker && Math.abs(blocker.s - task.crawler) <= UNCLOG.reach;
  label(
    ctx,
    task.allCleared ? 'P1  terug naar het luik' : `P1  ${button(AGILITY)} vasthouden`,
    crawler.x,
    crawler.y + 46,
    BLUE,
  );
  const overloaded = task.age - task.overloadAt < UNCLOG.overloadTime;
  if (overloaded) label(ctx, 'OVERDRUK!', GAUGE.x, GAUGE.y - 58, '#ff8a7a');
  else if (atClog && task.needsPressure) label(ctx, 'MEER DRUK!', GAUGE.x, GAUGE.y - 58, '#ffd27a');
  label(ctx, 'Houd omlaag vast om te sluiten', 910, 420, '#9fb5ad', 'right');
  drawDecorativeFrame(ctx);
  const title = CRAFT_UI.title;
  ctx.font = `${title.fontWeight} ${title.fontSize}px ${title.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = title.color;
  ctx.fillText('Afzuigschacht', title.x, title.y, title.maxWidth);
  ctx.restore();
}
