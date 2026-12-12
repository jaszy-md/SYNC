import { benchFrame } from '../crafting/craftingConfig.js';
import { drawDecorativeFrame } from '../crafting/craftingChrome.js';
import { CRAFT_UI } from '../crafting/visualConfig.js';
import { AGILITY } from '../powers/ancientEnergy.js';
import { TOOLS, UNCLOG, VIEW_CENTER } from './unclogTask.js';

// Agility's point of view inside the pipe: a riveted tunnel that scrolls with Strength's rope,
// the current plug growing as the cleaner gets close, and the held spray / brush at the bottom.
// Tools are drawn in code for now; drawTool is the single place to swap in images later.
const BLUE = '#5fdcff';
const GOLD = '#ffb347';
const RING_GAP = 60;
const C = VIEW_CENTER;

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

// Perspective: how big something at `ahead` pixels in front of the cleaner looks.
const perspective = (ahead) => Math.max(0.08, Math.min(1, 140 / (140 + Math.max(0, ahead))));

function drawTunnel(ctx, task) {
  const grad = ctx.createRadialGradient?.(C.x, C.y, 10, C.x, C.y, 420);
  if (grad) {
    grad.addColorStop(0, '#020606');
    grad.addColorStop(0.5, '#132224');
    grad.addColorStop(1, '#2c3f42');
    ctx.fillStyle = grad;
  } else ctx.fillStyle = '#132224';
  ctx.fillRect(0, 0, 960, 480);
  // Rings (pipe joints) slide toward the viewer while the rope goes down.
  const offset = task.rope % RING_GAP;
  for (let ahead = 600 - offset; ahead > -RING_GAP; ahead -= RING_GAP) {
    const s = perspective(ahead);
    const r = 470 * s;
    ctx.globalAlpha = Math.min(1, s * 1.6);
    ctx.strokeStyle = '#4c666a';
    ctx.lineWidth = 2 + 10 * s;
    ctx.beginPath();
    ctx.ellipse(C.x, C.y, r, r * 0.78, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#9db3a8';
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      ctx.fillRect(
        C.x + Math.cos(a) * r - 2 * s,
        C.y + Math.sin(a) * r * 0.78 - 2 * s,
        5 * s,
        5 * s,
      );
    }
  }
  ctx.globalAlpha = 1;
  // Rust and moss streaks along the walls.
  ctx.fillStyle = '#6b4a2a55';
  for (let i = 0; i < 6; i++) {
    const a = i * 1.1 + 0.4;
    ctx.beginPath();
    ctx.moveTo(C.x + Math.cos(a) * 60, C.y + Math.sin(a) * 46);
    ctx.lineTo(C.x + Math.cos(a + 0.08) * 500, C.y + Math.sin(a + 0.08) * 390);
    ctx.lineTo(C.x + Math.cos(a - 0.05) * 500, C.y + Math.sin(a - 0.05) * 390);
    ctx.fill();
  }
}

function leafShape(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b3a1c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-size, 0);
  ctx.lineTo(size, 0);
  ctx.stroke();
  ctx.restore();
}

function drawBlob(ctx, blob, s, time) {
  if (blob.dirt <= 0) return;
  const x = C.x + (blob.x - C.x) * s;
  const y = C.y + (blob.y - C.y) * s;
  const r = blob.r * s * (0.55 + 0.45 * blob.dirt);
  ctx.save();
  ctx.globalAlpha = 0.35 + 0.65 * blob.dirt;
  if (blob.kind === 'leaves') {
    const colors = ['#7c8a3a', '#9b7a32', '#5e7a32', '#a86b2c'];
    for (let i = 0; i < 7; i++) {
      const a = i * 2.3;
      const d = r * 0.55 * ((i % 3) / 2);
      leafShape(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.55, a, colors[i % 4]);
    }
  } else if (blob.kind === 'crust') {
    ctx.fillStyle = '#5b4128';
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const k = 0.8 + ((i * 37) % 5) / 12;
      ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * k, y + Math.sin(a) * r * k);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3c2a19';
    for (let i = 0; i < 5; i++)
      ctx.fillRect(x + Math.cos(i * 1.9) * r * 0.5, y + Math.sin(i * 1.9) * r * 0.5, 4 * s, 3 * s);
    if (blob.wet > 0) {
      // Soaked crust darkens and gets a wet shine.
      ctx.fillStyle = `rgba(40, 70, 90, ${blob.wet * 0.45})`;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(200, 240, 255, ${blob.wet * 0.6})`;
      ctx.beginPath();
      ctx.ellipse(x - r * 0.3, y - r * 0.35, r * 0.28, r * 0.1, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const wobble = Math.sin(time * 3 + blob.x) * 0.06;
    ctx.fillStyle = '#6fae3a';
    ctx.beginPath();
    ctx.ellipse(x, y, r * (1 + wobble), r * (0.85 - wobble), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4c8a2a';
    for (let i = -1; i <= 1; i++) {
      const drip = r * (0.5 + 0.25 * Math.sin(time * 2 + i));
      ctx.fillRect(x + i * r * 0.4 - 3 * s, y + r * 0.6, 6 * s, drip);
    }
    ctx.fillStyle = '#d8ffb088';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.35, y - r * 0.35, r * 0.25, r * 0.12, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlug(ctx, task, time) {
  const blocker = task.blocker;
  if (!blocker) return;
  const s = perspective(blocker.depth - task.rope);
  // The packed mass behind the blobs: thins out as the blobs are cleared.
  const left = blocker.blobs.reduce((sum, blob) => sum + blob.dirt, 0) / blocker.blobs.length;
  ctx.fillStyle = `rgba(42, 32, 20, ${0.35 + 0.5 * left})`;
  ctx.beginPath();
  ctx.ellipse(C.x, C.y, 175 * s, 140 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const blob of blocker.blobs) drawBlob(ctx, blob, s, time);
}

function drawRush(ctx, task) {
  // Air breaking through a cleared plug: streaks flying past the viewer.
  const fresh = task.plugs.find(
    (plug) => plug.clearedAt !== null && task.age - plug.clearedAt < 0.9,
  );
  if (!fresh) return;
  const t = (task.age - fresh.clearedAt) / 0.9;
  ctx.save();
  ctx.strokeStyle = `rgba(220, 250, 255, ${0.7 * (1 - t)})`;
  ctx.lineWidth = 3;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const r0 = 40 + t * 300;
    ctx.beginPath();
    ctx.moveTo(C.x + Math.cos(a) * r0, C.y + Math.sin(a) * r0 * 0.78);
    ctx.lineTo(C.x + Math.cos(a) * (r0 + 70), C.y + Math.sin(a) * (r0 + 70) * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLamp(ctx, task) {
  // Head lamp: everything outside the beam stays dim.
  const grad = ctx.createRadialGradient?.(task.aim.x, task.aim.y, 30, task.aim.x, task.aim.y, 380);
  if (!grad) return;
  grad.addColorStop(0, 'rgba(255, 240, 200, 0.12)');
  grad.addColorStop(0.4, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 960, 480);
}

function drawEffects(ctx, task) {
  for (const effect of task.effects) {
    const t = (task.age - effect.at) / 0.8;
    const fade = 1 - t;
    ctx.save();
    if (effect.kind === 'foam') {
      const d = 8 + t * 30;
      ctx.fillStyle = `rgba(240, 250, 255, ${fade * 0.8})`;
      ctx.beginPath();
      ctx.arc(
        effect.x + Math.cos(effect.a) * d,
        effect.y + Math.sin(effect.a) * d,
        4 + t * 6,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    } else if (effect.kind === 'scrub') {
      const d = 10 + t * 60;
      ctx.fillStyle = `rgba(120, 90, 50, ${fade})`;
      ctx.fillRect(
        effect.x + Math.cos(effect.a) * d,
        effect.y + Math.sin(effect.a) * d + t * t * 40,
        5,
        4,
      );
    } else {
      const d = t * 50;
      const x = effect.x + Math.cos(effect.a) * d;
      const y = effect.y + Math.sin(effect.a) * d;
      ctx.strokeStyle = `rgba(255, 240, 150, ${fade})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 6, y);
      ctx.lineTo(x + 6, y);
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x, y + 6);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawReticle(ctx, task) {
  const target = task.target();
  const { x, y } = task.aim;
  ctx.save();
  ctx.strokeStyle = target ? '#8dffa8' : task.inZone ? '#ffffffcc' : '#ffffff55';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 18, 0, Math.PI * 2);
  ctx.stroke();
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * 12, y + dy * 12);
    ctx.lineTo(x + dx * 26, y + dy * 26);
    ctx.stroke();
  }
  ctx.restore();
}

// Trigger spray bottle, held from below. Origin = bottom centre of the bottle.
function drawSpray(ctx, using, time) {
  ctx.fillStyle = '#3f86b8';
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.lineTo(-30, -92);
  ctx.quadraticCurveTo(-30, -110, -14, -112);
  ctx.lineTo(14, -112);
  ctx.quadraticCurveTo(30, -110, 30, -92);
  ctx.lineTo(30, 0);
  ctx.fill();
  // Liquid level and label.
  ctx.fillStyle = '#7fd4f0aa';
  ctx.fillRect(-26, -62, 52, 62);
  ctx.fillStyle = '#e8f1e4';
  ctx.fillRect(-22, -58, 44, 26);
  ctx.fillStyle = '#3f86b8';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SPRAY', 0, -41);
  ctx.fillStyle = '#ffffff55';
  ctx.fillRect(-24, -104, 6, 90);
  // Neck, head and nozzle.
  ctx.fillStyle = '#d9d2c2';
  ctx.fillRect(-10, -126, 20, 14);
  ctx.fillStyle = '#e9e3d5';
  ctx.beginPath();
  ctx.moveTo(-16, -126);
  ctx.lineTo(-16, -150);
  ctx.lineTo(34, -150);
  ctx.lineTo(40, -142);
  ctx.lineTo(16, -136);
  ctx.lineTo(16, -126);
  ctx.fill();
  ctx.fillStyle = '#c2462e';
  ctx.fillRect(38, -149, 8, 8);
  // Trigger, pulled in while spraying.
  const pull = using ? 5 + Math.sin(time * 30) : 0;
  ctx.fillStyle = '#c9c0ac';
  ctx.beginPath();
  ctx.moveTo(14 - pull, -136);
  ctx.quadraticCurveTo(30 - pull, -118, 22 - pull, -100);
  ctx.lineTo(16 - pull, -102);
  ctx.quadraticCurveTo(22 - pull, -118, 8 - pull, -134);
  ctx.fill();
}

// Scrub brush: wooden block with bristles, handle towards the viewer.
function drawBrush(ctx, using, time) {
  const scrub = using ? Math.sin(time * 26) * 10 : 0;
  ctx.translate(scrub, 0);
  ctx.fillStyle = '#8a5a32';
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(-8, -86);
  ctx.lineTo(8, -86);
  ctx.lineTo(12, 0);
  ctx.fill();
  ctx.fillStyle = '#6a4224';
  ctx.fillRect(-2, -80, 4, 74);
  ctx.fillStyle = '#a8703e';
  ctx.beginPath();
  ctx.moveTo(-46, -86);
  ctx.lineTo(46, -86);
  ctx.lineTo(40, -108);
  ctx.lineTo(-40, -108);
  ctx.fill();
  ctx.fillStyle = '#7a4c28';
  ctx.fillRect(-40, -96, 80, 3);
  ctx.strokeStyle = '#e6cf8a';
  ctx.lineWidth = 3;
  for (let i = -36; i <= 36; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, -108);
    ctx.lineTo(i + (using ? -scrub * 0.3 : 0), -128);
    ctx.stroke();
  }
}

function drawTool(ctx, tool, active, using, time) {
  if (tool === 'spray') drawSpray(ctx, active && using, time);
  else drawBrush(ctx, active && using, time);
}

function drawHands(ctx, task, time) {
  TOOLS.forEach((tool, i) => {
    const active = i === task.tool;
    const baseX = tool === 'spray' ? 660 : 300;
    ctx.save();
    if (active) {
      // The held tool leans towards the aim point.
      const lean = Math.max(-0.35, Math.min(0.35, (task.aim.x - baseX) / 900));
      ctx.translate(baseX + (task.aim.x - C.x) * 0.15, 470 + (task.aim.y - C.y) * 0.08);
      ctx.rotate(lean);
    } else {
      ctx.translate(baseX, 530);
      ctx.globalAlpha = 0.55;
    }
    // Hand around the grip.
    drawTool(ctx, tool, active, task.using, time);
    ctx.fillStyle = '#5fb8d8';
    ctx.beginPath();
    ctx.ellipse(0, -18, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  // Spray mist from the nozzle to the aim point.
  if (TOOLS[task.tool] === 'spray' && task.using) {
    ctx.save();
    const nx = 660 + (task.aim.x - C.x) * 0.15 + 40;
    const ny = 470 + (task.aim.y - C.y) * 0.08 - 146;
    ctx.fillStyle = 'rgba(200, 240, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(nx, ny);
    ctx.lineTo(task.aim.x - 26, task.aim.y - 18);
    ctx.lineTo(task.aim.x + 26, task.aim.y + 18);
    ctx.fill();
    ctx.restore();
  }
}

function drawMeter(ctx, task) {
  // Strength's view of the rope: how deep the cleaner hangs, where the plugs are.
  const x = 70,
    top = 120,
    h = 250;
  ctx.fillStyle = '#0b1416cc';
  ctx.fillRect(x - 34, top - 20, 68, h + 40);
  ctx.fillStyle = '#c9a36a';
  ctx.fillRect(x - 2, top, 4, h);
  for (const plug of task.plugs) {
    const y = top + (plug.depth / UNCLOG.depth) * h;
    ctx.fillStyle = plug.cleared ? '#5fd17a' : '#c8843a';
    ctx.fillRect(x - 22, y - 3, 44, 6);
  }
  const ry = top + (task.rope / UNCLOG.depth) * h;
  ctx.fillStyle = BLUE;
  ctx.beginPath();
  ctx.arc(x, ry, 8, 0, Math.PI * 2);
  ctx.fill();
}

function hintText(task) {
  if (task.allCleared) return ['P2: trek het touw omhoog!', GOLD];
  if (task.hint === 'far') return ['P2: laat zakken / trek op', GOLD];
  if (task.hint === 'steady') return ['HOUD HET TOUW STIL', '#ffd27a'];
  if (task.hint) return [task.hint, '#ff9a7a'];
  return null;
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
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 960, 480);
  ctx.clip();
  drawTunnel(ctx, task);
  drawPlug(ctx, task, time);
  drawRush(ctx, task);
  drawLamp(ctx, task);
  drawEffects(ctx, task);
  if (!task.allCleared) drawReticle(ctx, task);
  drawHands(ctx, task, time);
  ctx.restore();
  drawMeter(ctx, task);
  const button = bindings[AGILITY]?.label ?? 'interactie';
  label(ctx, 'P2  omhoog / omlaag: touw', 70, 80, GOLD, 'left');
  label(ctx, 'P1  richten  ·  Q / B: wissel', 890, 80, BLUE, 'right');
  label(ctx, `P1  ${button} vasthouden: ${TOOLS[task.tool]}`, 890, 108, BLUE, 'right');
  const hint = hintText(task);
  if (hint) label(ctx, hint[0], 480, 420, hint[1]);
  drawDecorativeFrame(ctx);
  const title = CRAFT_UI.title;
  ctx.font = `${title.fontWeight} ${title.fontSize}px ${title.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = title.color;
  ctx.fillText('Afzuigbuis', title.x, title.y, title.maxWidth);
  ctx.restore();
}
