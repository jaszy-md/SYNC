import { benchFrame } from '../crafting/craftingConfig.js';
import { drawDecorativeFrame } from '../crafting/craftingChrome.js';
import { CRAFT_UI } from '../crafting/visualConfig.js';
import { AGILITY } from '../powers/ancientEnergy.js';
import { TOOLS, UNCLOG } from './unclogTask.js';

const METAL = '#425a62';
const METAL_DARK = '#182c34';
const METAL_LIGHT = '#aec4b6';
const BLUE = '#5fdcff';
const GOLD = '#ffb347';
const MOSS = ['#4f7a3a', '#6f9a48', '#3b5d2e'];
const SHAFT = { x: 390, w: 180 };
const TOP = 90;
const VIEW = 330;

function label(ctx, text, x, y, color, align = 'center') {
  ctx.save();
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const w = ctx.measureText?.(text)?.width ?? text.length * 9;
  const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.fillStyle = '#0b1416cc';
  ctx.fillRect(left - 6, y - 11, w + 12, 22);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function toolIcon(ctx, tool, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (tool === 'zaag') {
    ctx.moveTo(-size, size * 0.4);
    ctx.lineTo(size, -size * 0.4);
    ctx.stroke();
    for (let i = -2; i <= 2; i++) ctx.fillRect(i * size * 0.35 - 1, -i * size * 0.14 + 3, 3, 4);
  } else if (tool === 'schep') {
    ctx.moveTo(0, -size);
    ctx.lineTo(0, size * 0.3);
    ctx.stroke();
    ctx.fillRect(-size * 0.45, size * 0.3, size * 0.9, size * 0.7);
  } else {
    ctx.moveTo(-size * 0.8, size * 0.8);
    ctx.lineTo(size * 0.4, -size * 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(size * 0.55, -size * 0.55, size * 0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawClog(ctx, clog, y, time) {
  if (clog.cleared) return;
  const { x, w } = SHAFT;
  const shake = clog.progress > 0 ? Math.sin(time * 50) * clog.progress * 3 : 0;
  ctx.save();
  ctx.translate(shake, 0);
  if (clog.kind === 'roots') {
    ctx.strokeStyle = '#7a5532';
    ctx.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      const fromLeft = i % 2 === 0;
      ctx.beginPath();
      ctx.moveTo(fromLeft ? x : x + w, y - 20 + i * 8);
      ctx.quadraticCurveTo(x + w / 2, y - 30 + i * 12, fromLeft ? x + w - 20 : x + 20, y + i * 5);
      ctx.stroke();
    }
  } else if (clog.kind === 'mud') {
    ctx.fillStyle = '#5a4128';
    ctx.fillRect(x + 6, y - 14, w - 12, 34);
    ctx.fillStyle = MOSS[1];
    for (let i = 0; i < 9; i++) ctx.fillRect(x + 14 + i * 18, y - 16 + (i % 2) * 30, 9, 5);
  } else {
    ctx.save();
    ctx.translate(x + 8, y);
    ctx.rotate(0.12 - clog.progress * 0.9);
    ctx.fillStyle = '#8a4b2a';
    ctx.fillRect(0, -6, w - 16, 12);
    ctx.fillStyle = '#5c2f1a';
    for (let k = 20; k < w - 20; k += 30) ctx.fillRect(k, -8, 8, 16);
    ctx.restore();
  }
  ctx.restore();
}

export function drawUnclog(ctx, task, world, bindings = [], reduced = false) {
  if (!task.visible) return;
  const frame = benchFrame(world);
  const time = reduced ? 0 : task.age;
  const camera = Math.max(0, Math.min(UNCLOG.depth + 60 - VIEW, task.rope - VIEW * 0.45));
  const screenY = (depth) => TOP + depth - camera;
  const { x, w } = SHAFT;
  ctx.save();
  ctx.fillStyle = '#071b1c99';
  ctx.fillRect(0, 0, world.width, world.height);
  ctx.translate(frame.x, frame.y);
  ctx.scale(frame.scale, frame.scale);
  ctx.fillStyle = '#16231f';
  ctx.fillRect(0, 0, 960, 480);
  // Soil around the shaft.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 60, 960, 400);
  ctx.clip();
  ctx.fillStyle = '#2b2217';
  ctx.fillRect(x - 70, screenY(0), w + 140, 2000);
  ctx.fillStyle = '#3a2d1e';
  for (let d = 30; d < UNCLOG.depth + 100; d += 70) {
    ctx.fillRect(x - 60 + (d % 40), screenY(d), 14, 6);
    ctx.fillRect(x + w + 30 - (d % 30), screenY(d + 30), 12, 5);
  }
  // The pipe itself: wide, riveted facility metal, overgrown at the top.
  ctx.fillStyle = METAL_DARK;
  ctx.fillRect(x - 12, screenY(0), 12, 2000);
  ctx.fillRect(x + w, screenY(0), 12, 2000);
  ctx.fillStyle = '#0d1a1c';
  ctx.fillRect(x, screenY(0), w, 2000);
  for (let d = 0; d < UNCLOG.depth + 100; d += 90) {
    ctx.fillStyle = METAL;
    ctx.fillRect(x - 14, screenY(d), w + 28, 6);
    ctx.fillStyle = METAL_LIGHT;
    ctx.fillRect(x - 14, screenY(d), w + 28, 1);
  }
  ctx.fillStyle = MOSS[0];
  ctx.fillRect(x - 14, screenY(0) - 4, 60, 5);
  ctx.fillRect(x + w - 30, screenY(0) - 4, 44, 5);
  // Work zone of the current clog.
  const blocker = task.blocker;
  if (blocker) {
    const zoneY = screenY(blocker.depth);
    ctx.save();
    ctx.strokeStyle = task.inZone ? '#5fd17a' : '#5fd17a77';
    ctx.lineWidth = 2;
    ctx.setLineDash?.([6, 5]);
    for (const dy of [-UNCLOG.zone, UNCLOG.zone]) {
      ctx.beginPath();
      ctx.moveTo(x - 40, zoneY + dy);
      ctx.lineTo(x - 18, zoneY + dy);
      ctx.moveTo(x + w + 18, zoneY + dy);
      ctx.lineTo(x + w + 40, zoneY + dy);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Clogs sit just below Agility's work position.
  task.clogs.forEach((clog) => drawClog(ctx, clog, screenY(clog.depth) + 50, time));
  for (const piece of task.debris) {
    const t = task.age - piece.at;
    ctx.globalAlpha = Math.max(0, 1 - t / 1.4);
    ctx.fillStyle = piece.kind === 'mud' ? '#5a4128' : '#7a5532';
    ctx.fillRect(x + 20 + piece.i * 11, screenY(piece.depth) + 50 + t * (160 + piece.i * 9), 6, 5);
  }
  ctx.globalAlpha = 1;
  // Rope from the surface and Agility hanging on it with the selected tool.
  const ropeX = x + w / 2;
  const bodyY = screenY(task.rope);
  ctx.strokeStyle = '#8a6a3e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ropeX, screenY(0) - 40);
  ctx.lineTo(ropeX, bodyY);
  ctx.stroke();
  const sway = reduced || task.still > 0.3 ? 0 : Math.sin(task.age * 7) * 3;
  ctx.save();
  ctx.translate(ropeX + sway, bodyY);
  ctx.fillStyle = BLUE;
  ctx.shadowColor = BLUE;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(0, 8, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-5, 14, 10, 16);
  ctx.fillRect(-5, 30, 3, 9);
  ctx.fillRect(2, 30, 3, 9);
  ctx.shadowBlur = 0;
  const swing = task.using ? Math.sin(task.age * 18) * 0.5 : 0;
  ctx.translate(10, 26);
  ctx.rotate(0.6 + swing);
  toolIcon(ctx, TOOLS[task.tool], 6, 0, 8, '#e6dcc0');
  ctx.restore();
  // Surface: Strength's winch at the top of the shaft.
  const surface = screenY(0);
  if (surface > 50) {
    ctx.fillStyle = METAL;
    ctx.fillRect(ropeX - 70, surface - 48, 140, 8);
    ctx.fillStyle = '#b8862f';
    ctx.beginPath();
    ctx.arc(ropeX - 50, surface - 44, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Side panels: Strength's rope controls left, Agility's tool belt right.
  label(ctx, 'P2  omhoog / omlaag: touw', 200, 110, GOLD);
  ctx.fillStyle = '#0b1416aa';
  ctx.fillRect(130, 140, 140, 240);
  ctx.fillStyle = METAL;
  ctx.fillRect(196, 154, 8, 212);
  task.clogs.forEach((clog) => {
    const cy = 154 + (clog.depth / UNCLOG.depth) * 204;
    ctx.fillStyle = clog.cleared ? '#5fd17a' : '#c8843a';
    ctx.fillRect(166, cy + 2, 22, 4);
  });
  ctx.fillStyle = BLUE;
  ctx.fillRect(184, 154 + (task.rope / UNCLOG.depth) * 204, 32, 8);
  const button = bindings[AGILITY]?.label ?? 'interactie';
  label(ctx, 'P1  links/rechts: gereedschap', 760, 110, BLUE);
  TOOLS.forEach((tool, i) => {
    const tx = 690 + i * 70,
      ty = 180;
    ctx.fillStyle = i === task.tool ? '#26414a' : '#0b1416aa';
    ctx.fillRect(tx - 28, ty - 28, 56, 56);
    if (i === task.tool) {
      ctx.strokeStyle = BLUE;
      ctx.lineWidth = 2;
      ctx.strokeRect(tx - 28, ty - 28, 56, 56);
    }
    toolIcon(ctx, tool, tx, ty, 14, i === task.tool ? '#f5e1b5' : '#8c7f5f');
  });
  label(ctx, `P1  ${button} vasthouden: werken`, 760, 240, BLUE);
  // Feedback on what the pair needs to do right now.
  let hint = null;
  if (task.allCleared) hint = ['P2: trek het touw omhoog!', GOLD];
  else if (task.age - task.wrongAt < 0.6) hint = ['VERKEERD GEREEDSCHAP', '#ff8a7a'];
  else if (task.using && task.inZone && task.still < UNCLOG.steady)
    hint = ['HOUD HET TOUW STIL', '#ffd27a'];
  else if (task.using && !task.inZone) hint = ['NIET OP DE GOEDE HOOGTE', '#ffd27a'];
  if (hint) label(ctx, hint[0], 760, 310, hint[1]);
  if (blocker && blocker.progress > 0) {
    ctx.strokeStyle = BLUE;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(760, 370, 18, -Math.PI / 2, -Math.PI / 2 + blocker.progress * Math.PI * 2);
    ctx.stroke();
  }
  label(ctx, 'P1: houd omlaag vast om te sluiten', 910, 430, '#9fb5ad', 'right');
  drawDecorativeFrame(ctx);
  const title = CRAFT_UI.title;
  ctx.font = `${title.fontWeight} ${title.fontSize}px ${title.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = title.color;
  ctx.fillText('Afzuigschacht', title.x, title.y, title.maxWidth);
  ctx.restore();
}
