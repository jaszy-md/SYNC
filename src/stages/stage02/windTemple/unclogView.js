import { benchFrame } from '../../../shared/crafting/craftingConfig.js';
import { drawDecorativeFrame } from '../../../shared/crafting/craftingChrome.js';
import { CRAFT_UI } from '../../../shared/crafting/visualConfig.js';
import { getCharacterImage } from '../../../entities/player/characterAssets.js';
import { AGILITY, STRENGTH } from '../../../shared/powers/ancientEnergy.js';
import { TOOL_SLOTS, TOOLS, UNCLOG, VIEW, VIEW_CENTER } from './unclogTask.js';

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
function drawSpray(ctx, using, time, flip = 1) {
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
  // The label stays readable when the bottle is mirrored.
  ctx.save();
  ctx.scale(flip, 1);
  ctx.fillText('SPRAY', 0, -41);
  ctx.restore();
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

function drawTool(ctx, tool, active, using, time, flip = 1) {
  if (tool === 'spray') drawSpray(ctx, active && using, time, flip);
  else drawBrush(ctx, active && using, time);
}

// The held tool, first person, leaning towards the aim point.
function drawHeld(ctx, task, time) {
  const tool = TOOLS[task.tool];
  const baseX = 600;
  const baseY = 470;
  const lean = Math.max(-0.35, Math.min(0.35, (task.aim.x - baseX) / 700));
  const ox = baseX + (task.aim.x - C.x) * 0.12;
  const oy = baseY + (task.aim.y - C.y) * 0.08;
  // The nozzle always faces the aim: mirror the bottle when aiming to its left.
  const flip = task.aim.x < ox + 20 ? -1 : 1;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(lean);
  ctx.scale(flip, 1);
  drawTool(ctx, tool, true, task.using, time, flip);
  ctx.fillStyle = '#5fb8d8';
  ctx.beginPath();
  ctx.ellipse(0, -18, 22, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (tool === 'spray' && task.using) {
    // Mist from the nozzle to the aim point.
    const nx = ox + Math.cos(lean) * 42 * flip + Math.sin(lean) * 146;
    const ny = oy + Math.sin(lean) * 42 * flip - Math.cos(lean) * 146;
    ctx.save();
    ctx.fillStyle = 'rgba(200, 240, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(nx, ny);
    ctx.lineTo(task.aim.x - 26, task.aim.y - 18);
    ctx.lineTo(task.aim.x + 26, task.aim.y + 18);
    ctx.fill();
    ctx.restore();
  }
}

function rrect(ctx, x, y, w, h, r) {
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function panel(ctx, x, y, w, h, color) {
  ctx.save();
  ctx.fillStyle = '#0b1416e6';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  rrect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// Round badge with the character's face, cropped from the idle sprite like the health HUD.
function badge(ctx, player, x, y, r, color, tag) {
  ctx.save();
  ctx.fillStyle = '#162d40';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  const image = getCharacterImage(player?.character?.sprites?.idle);
  if (image) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r - 2, 0, Math.PI * 2);
    ctx.clip();
    const crop = Math.min(image.naturalWidth, image.naturalHeight * 0.3);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      image,
      (image.naturalWidth - crop) / 2,
      image.naturalHeight * 0.01,
      crop,
      crop,
      x - r + 2,
      y - r + 2,
      (r - 2) * 2,
      (r - 2) * 2,
    );
    ctx.restore();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  rrect(ctx, x + r - 16, y + r - 14, 30, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#0b1416';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tag, x + r - 1, y + r - 5);
  ctx.restore();
}

function small(ctx, text, x, y, color, size = 12) {
  ctx.save();
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function arrow(ctx, x, y, up, lit) {
  ctx.save();
  ctx.fillStyle = lit ? GOLD : '#3a4a4f';
  ctx.beginPath();
  const d = up ? -1 : 1;
  ctx.moveTo(x - 12, y - 6 * d);
  ctx.lineTo(x, y + 8 * d);
  ctx.lineTo(x + 12, y - 6 * d);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Right panel (arrow keys side): Strength on the winch. The drum turns and the cleaner on the rope goes up/down.
function drawRopePanel(ctx, task, player, time, hanging) {
  const x = 754,
    y = 70,
    w = 180,
    h = 372;
  panel(ctx, x, y, w, h, GOLD);
  badge(ctx, player, x + 46, y + 44, 28, GOLD, 'P2');
  small(ctx, 'TOUW', x + 130, y + 34, GOLD, 15);
  small(ctx, player?.character?.name ?? '', x + 130, y + 54, '#c9b48a');
  // Winch drum with a crank that turns with the rope.
  const drumX = x + 70,
    drumY = y + 104;
  const turn = (task.rope / 22) % (Math.PI * 2);
  ctx.save();
  ctx.fillStyle = '#6a4a2a';
  ctx.fillRect(drumX - 30, drumY - 14, 60, 28);
  ctx.strokeStyle = '#c9a36a';
  ctx.lineWidth = 2;
  for (let k = -24; k <= 24; k += 6) {
    ctx.beginPath();
    ctx.moveTo(drumX + k + Math.sin(turn) * 2, drumY - 14);
    ctx.lineTo(drumX + k - Math.sin(turn) * 2, drumY + 14);
    ctx.stroke();
  }
  ctx.translate(drumX + 38, drumY);
  ctx.rotate(turn);
  ctx.fillStyle = '#8f6a2a';
  ctx.fillRect(-3, -3, 22, 6);
  ctx.fillStyle = '#b8862f';
  ctx.beginPath();
  ctx.arc(19, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Pipe section with the rope and Agility hanging in it.
  const top = drumY + 26,
    bottom = y + h - 26,
    span = bottom - top;
  const px = drumX - 2;
  ctx.fillStyle = '#1b2a2e';
  ctx.fillRect(px - 20, top, 40, span);
  ctx.strokeStyle = '#425a62';
  ctx.lineWidth = 3;
  ctx.strokeRect(px - 20, top, 40, span);
  for (const plug of task.plugs) {
    const py = top + (plug.depth / UNCLOG.depth) * (span - 20) + 10;
    ctx.fillStyle = plug.cleared ? '#5fd17a55' : '#8a5a2a';
    ctx.beginPath();
    ctx.ellipse(px, py + 14, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const ry = top + (task.rope / UNCLOG.depth) * (span - 20) + 10;
  const sway = Math.sin(time * 3) * (task.ropeDirection ? 2 : 0.5);
  ctx.strokeStyle = '#c9a36a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(drumX - 20, drumY + 14);
  ctx.lineTo(px + sway, ry - 6);
  ctx.stroke();
  // Agility hangs on the rope: a mini jump-pose sprite looks the most like hanging.
  const image = getCharacterImage(hanging?.character?.sprites?.jump);
  if (image) {
    const h = 34;
    const w = (image.naturalWidth / image.naturalHeight) * h;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(image, px + sway - w / 2, ry - 8, w, h);
    ctx.restore();
  } else {
    ctx.fillStyle = BLUE;
    ctx.fillRect(px - 4 + sway, ry - 6, 8, 12);
  }
  // Up / down keys, lit while Strength moves the rope; a still light when it hangs still.
  const ax = x + 142;
  arrow(ctx, ax, top + 30, true, task.ropeDirection < 0);
  small(ctx, 'omhoog', ax, top + 52, '#c9b48a', 11);
  arrow(ctx, ax, top + 112, false, task.ropeDirection > 0);
  small(ctx, 'omlaag', ax, top + 90, '#c9b48a', 11);
  const still = task.still >= UNCLOG.steady;
  ctx.fillStyle = still ? '#5fd17a' : '#ff9a5a';
  ctx.beginPath();
  ctx.arc(ax, top + 160, 8, 0, Math.PI * 2);
  ctx.fill();
  small(ctx, still ? 'STIL' : 'BEWEEGT', ax, top + 182, still ? '#8dffa8' : '#ffb38a', 11);
}

function slotIcon(ctx, tool, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.42, 0.42);
  drawTool(ctx, tool, false, false, 0);
  ctx.restore();
}

// Left panel (WASD side): Agility's tools. Click a slot (mouse), Q / B to switch.
function drawToolPanel(ctx, task, player, bindings) {
  const x = 26,
    y = 70,
    w = 180,
    h = 372;
  panel(ctx, x, y, w, h, BLUE);
  badge(ctx, player, x + 46, y + 44, 28, BLUE, 'P1');
  small(ctx, 'GEREEDSCHAP', x + 124, y + 34, BLUE, 12);
  small(ctx, player?.character?.name ?? '', x + 120, y + 54, '#9fc8d4');
  TOOLS.forEach((tool, i) => {
    const slot = TOOL_SLOTS[i];
    const on = i === task.tool;
    ctx.save();
    ctx.fillStyle = on ? '#1d3a44' : '#111c20';
    ctx.strokeStyle = on ? BLUE : '#33484f';
    ctx.lineWidth = on ? 3 : 1.5;
    ctx.beginPath();
    rrect(ctx, slot.x, slot.y, slot.w, slot.h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    slotIcon(ctx, tool, slot.x + 40, slot.y + slot.h - 10);
    small(ctx, tool.toUpperCase(), slot.x + 108, slot.y + 32, on ? '#e9fbff' : '#7f969c', 13);
    small(
      ctx,
      tool === 'spray' ? 'slijm, inweken' : 'bladeren, schrobben',
      slot.x + 102,
      slot.y + 56,
      '#8fa9ae',
      9,
    );
  });
  const button = bindings[AGILITY]?.label ?? 'E';
  small(ctx, 'klik of Q / B: wissel', x + w / 2, y + 296, '#9fc8d4', 11);
  small(ctx, `${button} of muis vasthouden`, x + w / 2, y + 316, '#9fc8d4', 11);
  small(ctx, 'richten: muis / stick', x + w / 2, y + 336, '#9fc8d4', 11);
}

function hintText(task) {
  if (task.allCleared) return ['P2: trek het touw omhoog!', GOLD];
  if (task.hint === 'far') return ['P2: laat zakken / trek op', GOLD];
  if (task.hint === 'steady') return ['HOUD HET TOUW STIL', '#ffd27a'];
  if (task.hint) return [task.hint, '#ff9a7a'];
  return null;
}

export function drawUnclog(ctx, task, world, bindings = [], reduced = false, players = []) {
  if (!task.visible) return;
  const frame = benchFrame(world);
  const time = reduced ? 0 : task.age;
  ctx.save();
  ctx.fillStyle = '#071b1c99';
  ctx.fillRect(0, 0, world.width, world.height);
  ctx.translate(frame.x, frame.y);
  ctx.scale(frame.scale, frame.scale);
  ctx.fillStyle = '#0d1517';
  ctx.fillRect(0, 0, 960, 480);
  ctx.save();
  ctx.beginPath();
  rrect(ctx, VIEW.x, VIEW.y, VIEW.w, VIEW.h, 14);
  ctx.clip();
  drawTunnel(ctx, task);
  drawPlug(ctx, task, time);
  drawRush(ctx, task);
  drawLamp(ctx, task);
  drawEffects(ctx, task);
  if (!task.allCleared) drawReticle(ctx, task);
  drawHeld(ctx, task, time);
  ctx.restore();
  drawRopePanel(ctx, task, players[STRENGTH], time, players[AGILITY]);
  drawToolPanel(ctx, task, players[AGILITY], bindings);
  const hint = hintText(task);
  if (hint) label(ctx, hint[0], VIEW.x + VIEW.w / 2, VIEW.y + VIEW.h - 24, hint[1]);
  drawDecorativeFrame(ctx);
  const title = CRAFT_UI.title;
  ctx.font = `${title.fontWeight} ${title.fontSize}px ${title.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = title.color;
  ctx.fillText('Afzuigbuis', title.x, title.y, title.maxWidth);
  ctx.restore();
}
