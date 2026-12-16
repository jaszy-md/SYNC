import { drawHealthPortrait } from '../../ui/components/healthPortrait.js';
import { scaleHome, scalePan } from './anubisConfig.js';
import { drawCloseButton, bevelRect } from '../stage02/crafting/craftingChrome.js';
import { controllerButtons } from '../../core/input.js';
const grad = (ctx, x, y, h, colors) => {
  const g = ctx.createLinearGradient(x, y, x + h * 0.3, y + h);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
};
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = grad(ctx, x, y, h, ['#775027', '#302015', '#171c1b']);
  ctx.strokeStyle = '#c99b4c';
  ctx.lineWidth = 2;
  bevelRect(ctx, x, y, w, h, 7);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#e3bb6c45';
  ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
}
function text(ctx, value, x, y, size = 14, color = '#f3d9a1') {
  ctx.fillStyle = color;
  ctx.font = `600 ${size}px Georgia,serif`;
  ctx.textAlign = 'center';
  ctx.fillText(value, x, y);
}
export function drawBalance(ctx, angle, shine = 0) {
  const fill = grad(ctx, 430, 185, 260, ['#ffe8a0', '#d3a33c', '#755124']);
  ctx.save();
  panel(ctx, 405, 405, 150, 30);
  panel(ctx, 390, 432, 180, 12);
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#76501d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(469, 211);
  ctx.lineTo(458, 399);
  ctx.quadraticCurveTo(480, 416, 502, 399);
  ctx.lineTo(491, 211);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#284d60';
  ctx.fillRect(471, 266, 18, 85);
  ctx.strokeStyle = '#e5c16e';
  ctx.strokeRect(471, 266, 18, 85);
  for (let j = 0; j < 4; j++) {
    ctx.beginPath();
    ctx.moveTo(466, 370 + j * 7);
    ctx.lineTo(494, 370 + j * 7);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(480, 195);
  ctx.rotate(angle);
  ctx.fillStyle = fill;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-158, 0);
  ctx.bezierCurveTo(-115, -20, -62, -8, 0, -12);
  ctx.bezierCurveTo(62, -8, 115, -20, 158, 0);
  ctx.lineTo(144, 8);
  ctx.quadraticCurveTo(70, 13, 0, 9);
  ctx.quadraticCurveTo(-70, 13, -144, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#fff0ad';
  ctx.lineWidth = 1;
  for (let side of [-1, 1])
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(side * (18 + i * 13), -6);
      ctx.lineTo(side * (26 + i * 13), 6);
      ctx.stroke();
    }
  ctx.restore();
  for (const id of [0, 1]) {
    const p = scalePan(id, angle),
      top = 195 + (id ? 135 : -135) * Math.sin(angle);
    for (const side of [-1, 1]) {
      ctx.strokeStyle = '#785321';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p.x, top + 7);
      ctx.lineTo(p.x + side * 54, p.y);
      ctx.stroke();
      ctx.strokeStyle = '#f0ca6c';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.lineDashOffset = id ? 2 : 0;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = grad(ctx, p.x - 65, p.y, 65, ['#ffe6a2', '#c99832', '#6e4b21']);
    ctx.strokeStyle = '#8c6225';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x - 64, p.y);
    ctx.bezierCurveTo(p.x - 48, p.y + 59, p.x + 48, p.y + 59, p.x + 64, p.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffdc87';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 64, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#85602d';
    ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(p.x + i * 14, p.y + 10);
      ctx.quadraticCurveTo(p.x + i * 11, p.y + 26, p.x, p.y + 39);
      ctx.stroke();
    }
    if (shine) {
      ctx.save();
      ctx.globalAlpha = shine * 0.3;
      ctx.fillStyle = '#ffda78';
      ctx.shadowBlur = 22;
      ctx.shadowColor = '#ffe19b';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 5, 60, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#72501f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(480, 195, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#f5d580';
  ctx.beginPath();
  ctx.arc(480, 195, 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#bb8a35';
  ctx.beginPath();
  ctx.arc(480, 195, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function bindings(method, id) {
  if (method?.type === 'controller') {
    const primary = controllerButtons(method.controllerId).jump;
    return `${primary} · oppakken / plaatsen   ${/nintendo|switch/i.test(method.controllerId) ? 'A' : /playstation|dual/i.test(method.controllerId) ? '○' : 'B'} · terug`;
  }
  const layout = method?.layout ?? id;
  return `${layout ? 'Pijlen' : 'WASD'} · bewegen    ${layout ? 'Enter' : 'E'} · oppakken / plaatsen`;
}
function drawSync(ctx, p) {
  const t = p.balance.syncAge,
    reach = Math.min(1, t / 0.85),
    focus = { x: 480, y: 142 };
  ctx.save();
  for (const id of [0, 1]) {
    const from = { x: id ? 810 : 150, y: 244 };
    const end = { x: from.x + (focus.x - from.x) * reach, y: from.y + (focus.y - from.y) * reach };
    const beam = ctx.createLinearGradient(from.x, from.y, end.x, end.y);
    beam.addColorStop(0, id ? '#edbd5b' : '#8fcbd5');
    beam.addColorStop(1, '#fff0b0');
    ctx.strokeStyle = beam;
    ctx.shadowColor = id ? '#edbd5b' : '#8fcbd5';
    ctx.shadowBlur = 15;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo((from.x + end.x) / 2, from.y - 110, end.x, end.y);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fff3c9';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    for (let i = 0; i < 11; i++) {
      const a = ((t * 0.65 + i * 0.093) % 1) * reach;
      const x = from.x + (focus.x - from.x) * a,
        y = from.y + (focus.y - from.y) * a - Math.sin(a * Math.PI) * 58;
      ctx.fillStyle = i % 2 ? '#fff5ce' : '#efd077';
      ctx.fillRect(x - 1, y - 1, 2.4, 2.4);
    }
    ctx.fillStyle = id ? '#edd187' : '#b8e3dd';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 7;
    text(ctx, 'IN BALANS', id ? 810 : 150, 441, 17, id ? '#edd187' : '#b8e3dd');
  }
  if (t > 0.65) {
    const a = Math.min(1, (t - 0.65) / 0.3);
    ctx.globalAlpha *= a;
    const halo = ctx.createRadialGradient(480, 237, 8, 480, 237, 125);
    halo.addColorStop(0, '#ffecb14d');
    halo.addColorStop(1, '#ffdf8100');
    ctx.fillStyle = halo;
    ctx.fillRect(350, 140, 260, 195);
    ctx.shadowColor = '#f9d782';
    ctx.shadowBlur = 17;
    ctx.strokeStyle = '#765728';
    ctx.lineWidth = 4;
    ctx.textAlign = 'center';
    ctx.font = 'bold 70px Georgia';
    ctx.strokeText('SYNC', 480, 253);
    ctx.fillStyle = '#ffedb2';
    ctx.fillText('SYNC', 480, 253);
    ctx.shadowBlur = 0;
    text(ctx, 'SAMEN IN EVENWICHT', 480, 278, 12, '#e7d49e');
  }
  ctx.restore();
}
export function drawAnubisPanel(ctx, p, stage, frame) {
  ctx.save();
  ctx.fillStyle = grad(ctx, frame.x, frame.y, frame.h, ['#48301e', '#211d18', '#4a3220']);
  ctx.strokeStyle = '#d3a447';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(frame.x, frame.y, frame.w, frame.h, 18);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#f0d48b';
  ctx.lineWidth = 1.3;
  ctx.strokeRect(frame.x + 7, frame.y + 7, frame.w - 14, frame.h - 14);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-45, -65, 1050, 560);
  ctx.clip();
  ctx.strokeStyle = '#9f71302e';
  ctx.lineWidth = 1;
  for (let y = -60; y < 500; y += 44) {
    ctx.beginPath();
    ctx.moveTo(-50, y);
    ctx.lineTo(1010, y);
    ctx.stroke();
    for (let x = -90; x < 1020; x += 110) ctx.strokeRect(x + (y % 88 ? 55 : 0), y, 110, 44);
  }
  ctx.strokeStyle = '#b2833c55';
  ctx.lineWidth = 23;
  ctx.beginPath();
  ctx.ellipse(480, 335, 189, 256, 0, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
  for (const x of [300, 627]) {
    panel(ctx, x, 96, 33, 270);
    for (let i = 0; i < 5; i++)
      stage.assets.glyph(
        ctx,
        x + 16,
        127 + i * 49,
        ['ankh', 'eye', 'scarab', 'wave', 'sun'][i],
        '#b48b4b',
        21,
      );
  }
  stage.assets.anubis(ctx, 480, 391, 225, 314, p.balance.state === 'sync' ? 1 : 0);
  panel(ctx, 245, -65, 470, 55);
  text(ctx, 'THE SCALES OF ANUBIS', 480, -30, 29, '#ffe0a2');
  for (const id of [0, 1]) {
    const x = id ? 685 : 25;
    panel(ctx, x, 39, 250, 42);
    const cx = x + 125,
      cy = 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(cx - 24, cy - 24);
    ctx.scale(2, 2);
    drawHealthPortrait(ctx, stage.players[id].character, 0, 0);
    ctx.restore();
    ctx.strokeStyle = id ? '#e6c576' : '#9bdae0';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, 'SPELER ' + (id + 1), cx, 60, 17, id ? '#efd7a7' : '#b0dce1');
    text(ctx, stage.players[id].character.name, cx, 76, 11, '#c7c1a8');
    panel(ctx, x, 89, 250, 326);
    for (let row = 1; row <= 3; row++) {
      ctx.fillStyle = grad(ctx, x, 89 + row * 106, 9, ['#d5a252', '#79502b']);
      ctx.fillRect(x + 7, 89 + row * 106, 236, 8);
      ctx.strokeStyle = '#ead09a66';
      ctx.beginPath();
      ctx.moveTo(x + 7, 89 + row * 106);
      ctx.lineTo(x + 243, 89 + row * 106);
      ctx.stroke();
    }
    for (const item of p.balance.items[id]) {
      const home = scaleHome(id, item.index),
        isHeld = p.balance.held[id]?.item === item;
      if (item.placed || isHeld) {
        ctx.save();
        ctx.globalAlpha = 0.12;
        stage.assets.scaleItem(ctx, item.kind, home.x, home.y, 64, false);
        ctx.restore();
      }
    }
  }
  drawBalance(ctx, p.balance.angle, p.balance.state === 'sync' ? 1 : 0);
  stage.assets.glyph(ctx, 480, 302, 'ankh', '#ebc774', 31);
  for (const id of [0, 1]) {
    const c = p.cursors[id],
      hover = p.itemAt(id);
    for (const item of p.balance.items[id]) {
      const pos = p.positions[id][item.index];
      stage.assets.scaleItem(
        ctx,
        item.kind,
        pos.x,
        pos.y,
        p.sizes[id][item.index] *
          (item.kind === 'stone' ? 0.82 : item.kind === 'boulder' ? 1.08 : 1),
        p.balance.state === 'sync' || hover === item || p.balance.held[id]?.item === item,
      );
    }
    const selected = p.balance.held[id]?.item ?? hover;
    if (p.balance.held[id]) {
      const pan = scalePan(id, p.balance.angle);
      ctx.save();
      ctx.strokeStyle = id ? '#ffe09a' : '#a0e3e7';
      ctx.fillStyle = id ? '#edc16722' : '#7bd2dd22';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.ellipse(pan.x, pan.y - 9, 58, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    if (selected) text(ctx, selected.name, id ? 810 : 150, 441, 14, id ? '#e6c997' : '#acd7dc');
    text(ctx, bindings(p.methods[id], id), id ? 805 : 155, 476, 10, '#c7c1a8');
    ctx.strokeStyle = p.errors[id] > 0 ? '#e28763' : id ? '#e8c986' : '#8bd5df';
    ctx.lineWidth = 1.8;
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(c.x + sx * 7, c.y + sy * 13);
      ctx.lineTo(c.x + sx * 13, c.y + sy * 13);
      ctx.lineTo(c.x + sx * 13, c.y + sy * 7);
      ctx.stroke();
    }
    text(ctx, 'P' + (id + 1), c.x + 23, c.y - 15, 10, id ? '#e8c986' : '#8bd5df');
  }
  for (const impact of p.impacts) {
    ctx.save();
    ctx.globalAlpha = (1 - impact.age / 0.55) * 0.75;
    ctx.fillStyle = impact.owner ? '#ffdda0' : '#b8e3dd';
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7,
        r = impact.age * 38;
      ctx.fillRect(impact.x + Math.cos(a) * r, impact.y + Math.sin(a) * r - impact.age * 18, 2, 2);
    }
    ctx.restore();
  }
  ctx.fillStyle = '#392d1b';
  ctx.fillRect(438, 414, 84, 5);
  ctx.fillStyle = '#f0d48a';
  ctx.fillRect(438, 414, 84 * Math.min(1, p.balance.stable / 1.15), 5);
  text(ctx, 'Vind samen de balans', 480, 476, 19);
  if (p.balance.state === 'playing')
    drawCloseButton(ctx, { cursor: p.cursors[p.pointerOwner], age: p.age, closePressedAt: null });
  if (p.balance.state === 'sync') drawSync(ctx, p);
  ctx.restore();
}
