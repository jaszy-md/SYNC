import { polygon } from '../egyptAssets.js';
import { drawDoorFrame, drawDoorway } from '../pyramidDoorway.js';
import { CHEST_TIMES } from './gemChest.js';
import { drawGem } from './gemView.js';
import { drawOpenNote, drawPots, drawRoaches } from './potsView.js';
import { GEMS } from './riddle.js';
import {
  drawGauntletItem,
  drawPlates,
  drawRiddleFront,
  drawRiddleOverlay,
  drawSawBar,
  drawTrapsBehind,
} from './riddleView.js';
import { drawFallingAltar, drawFinale, drawShaft } from './summitView.js';
import { SAW_HITS } from './hiddenTomb.js';
import { drawMummy, drawMummyEffects, drawMummyHealth } from './mummyView.js';
import { drawTombImage, tombWidth } from './tombImages.js';
import { CHAMBER as C, GALLERY as G, LEFT, RIGHT, TERRACE as T } from './tombLayout.js';

const clamp = (v) => Math.max(0, Math.min(1, v));
const STAFF_HEIGHT = 74;
const inView = (s, top, bottom) => s.camera.y - 330 < bottom && s.camera.y + 330 > top;

function stone(ctx, s, r, light = true) {
  ctx.fillStyle = '#171a1966';
  ctx.fillRect(r.x + 5, r.y + r.h, r.w, 6);
  s.assets.sandstone(ctx, r.x, r.y, r.w, r.h, light);
}
function door(ctx, s, r) {
  drawDoorway(ctx, s, r);
  drawDoorFrame(ctx, r);
}
// Blocks inside the hidden chamber take the colour of its torch light.
function chamberTint(ctx, r, amount = 1) {
  const shade = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  shade.addColorStop(0, '#8a4f1cb0');
  shade.addColorStop(1, '#4a2509e0');
  ctx.save();
  ctx.globalAlpha *= amount;
  ctx.fillStyle = shade;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.restore();
}
function chamberStone(ctx, s, r) {
  stone(ctx, s, r);
  chamberTint(ctx, r);
  ctx.fillStyle = '#e9a955';
  ctx.fillRect(r.x, r.y, r.w, 2);
}
// Painted band and hieroglyphs that repeat along a wall.
function frieze(ctx, s, y, from, to) {
  ctx.save();
  ctx.fillStyle = '#6b5836';
  ctx.fillRect(from, y, to - from, 34);
  ctx.fillStyle = '#c9a75f';
  ctx.fillRect(from, y, to - from, 2);
  ctx.fillRect(from, y + 32, to - from, 2);
  const signs = ['eye', 'ankh', 'wave', 'scarab', 'sun'];
  for (let i = 0; from + 26 + i * 48 < to - 12; i++) {
    ctx.fillStyle = ['#3c6f86', '#a4492f', '#c9a75f'][i % 3];
    ctx.fillRect(from + 48 + i * 48, y + 5, 4, 24);
    s.assets.glyph(ctx, from + 26 + i * 48, y + 15, signs[i % signs.length], '#d9bd7c', 18);
  }
  ctx.restore();
}
function column(ctx, s, x, top, bottom) {
  s.assets.sandstone(ctx, x - 17, top + 30, 34, bottom - top - 30);
  polygon(
    ctx,
    [
      [x - 30, top],
      [x + 30, top],
      [x + 17, top + 34],
      [x - 17, top + 34],
    ],
    '#c9a75f',
    '#5e4a2a',
  );
  for (let i = -2; i <= 2; i++) {
    ctx.fillStyle = i % 2 ? '#a4492f' : '#3c6f86';
    ctx.fillRect(x + i * 9 - 2, top + 5, 4, 22);
  }
  for (const y of [top + 38, bottom - 26]) {
    ctx.fillStyle = '#3c6f86';
    ctx.fillRect(x - 17, y, 34, 5);
    ctx.fillStyle = '#c9a75f';
    ctx.fillRect(x - 17, y + 6, 34, 3);
  }
  s.assets.sandstone(ctx, x - 23, bottom - 14, 46, 14, true);
}
function drawStaffImage(ctx, height) {
  const w = tombWidth('staff', height);
  drawTombImage(ctx, 'staff', -w / 2, -height, w, height);
}
function drawPedestal(ctx, s) {
  const r = G.staff,
    x = r.x + r.w / 2;
  s.assets.sandstone(ctx, r.x, r.y + 12, r.w, r.h - 12, true);
  s.assets.sandstone(ctx, r.x + 8, r.y, r.w - 16, 12, true);
  if (s.tomb.staff.owner !== null) return;
  ctx.save();
  const beam = ctx.createLinearGradient(0, G.floor - 420, 0, G.floor);
  beam.addColorStop(0, '#ffe9a800');
  beam.addColorStop(1, '#ffe9a84d');
  polygon(
    ctx,
    [
      [x - 14, G.floor - 420],
      [x + 14, G.floor - 420],
      [x + 44, G.floor],
      [x - 44, G.floor],
    ],
    beam,
  );
  ctx.translate(x, r.y - 6 + (s.motion?.matches ? 0 : Math.sin(s.time * 2) * 3));
  drawStaffImage(ctx, 92);
  ctx.restore();
}
function drawSawGate(ctx, s) {
  const wall = G.sawWall,
    { saw } = s.tomb,
    { x, y, r } = G.saw;
  // Dark passage behind the gate.
  const shade = ctx.createLinearGradient(wall.x, 0, wall.x + 190, 0);
  shade.addColorStop(0, '#0b0e0f00');
  shade.addColorStop(1, '#0b0e0f99');
  ctx.fillStyle = shade;
  ctx.fillRect(wall.x + wall.w, G.camera - 330, RIGHT - wall.x, 560);
  ctx.fillStyle = '#15191a';
  ctx.fillRect(wall.x + 6, wall.y + wall.h, wall.w - 12, G.floor - wall.y - wall.h);
  if (saw.brokenAt === null) {
    const spin = s.motion?.matches ? 0.2 : s.time * (9 - saw.hits * 2.6);
    const shake = s.time - saw.hitAt < 0.2 ? Math.sin(s.time * 90) * 3 : 0;
    ctx.save();
    ctx.translate(x + shake, y);
    ctx.rotate(spin);
    drawBlade(ctx, r);
    ctx.strokeStyle = '#1c2529';
    ctx.lineWidth = 2;
    for (let i = 0; i < saw.hits * 3; i++) {
      ctx.rotate(2.1);
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(20, 5);
      ctx.lineTo(28, -3);
      ctx.lineTo(r - 8, 3);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    const age = s.time - saw.brokenAt;
    for (let i = 0; i < 5; i++) {
      const vx = [-150, -70, 40, 110, 190][i],
        fall = Math.min(age, 0.55 + i * 0.05);
      ctx.save();
      ctx.translate(
        x + vx * fall,
        Math.min(G.floor - 5, y + (-190 - i * 22) * fall + 620 * fall * fall),
      );
      ctx.rotate(i * 1.3 + fall * 9);
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.arc(-6, -4, r - 8, -0.35, 0.35);
      ctx.closePath();
      ctx.fillStyle = '#9ba7a8';
      ctx.fill();
      ctx.strokeStyle = '#4d5a5e';
      ctx.stroke();
      ctx.restore();
    }
  }
  s.assets.sandstone(ctx, wall.x, wall.y, wall.w, wall.h);
  s.assets.sandstone(ctx, wall.x - 10, wall.y + wall.h - 22, wall.w + 20, 22, true);
  ctx.fillStyle = '#a4492f';
  ctx.fillRect(wall.x - 4, wall.y + wall.h - 14, wall.w + 8, 5);
  s.assets.glyph(ctx, x, wall.y + wall.h - 60, 'eye', '#d9bd7c', 34);
}
function drawBlade(ctx, r) {
  const teeth = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2,
      radius = i % 2 ? r - 9 : r;
    teeth.push([
      Math.cos(a + (i % 2 ? 0.06 : 0)) * radius,
      Math.sin(a + (i % 2 ? 0.06 : 0)) * radius,
    ]);
  }
  ctx.lineWidth = 1.5;
  polygon(ctx, teeth, '#aeb9b8', '#5a676a');
  ctx.fillStyle = '#7f8c8d';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c69a45';
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c3335';
  ctx.fillRect(-3, -3, 6, 6);
}
function drawGalleryFloor(ctx, s) {
  const { tomb } = s,
    w = G.weakFloor;
  s.assets.sandstone(ctx, LEFT - 20, w.y, w.x - LEFT + 20, w.h, true);
  s.assets.sandstone(ctx, w.x + w.w, w.y, RIGHT + 20 - w.x - w.w, w.h, true);
  // Seen from the chamber these blocks are its ceiling.
  if (tomb.fallen)
    for (const [x, right] of [
      [LEFT - 20, w.x],
      [w.x + w.w, RIGHT + 20],
    ])
      chamberTint(ctx, { x, y: w.y, w: right - x, h: w.h }, 1 - tomb.dim);
  const age = tomb.fallen ? s.time - tomb.fallenAt : 0;
  if (tomb.fallen && age > 1.6) return;
  // The same blocks that carry the players break loose and tumble down.
  for (let i = 0; i < 5; i++) {
    const bw = w.w / 5,
      fall = Math.max(0, age - (i % 3) * 0.05),
      shake = tomb.crack > 0 && !tomb.fallen ? Math.sin(s.time * 70 + i) * 1.6 : 0;
    ctx.save();
    ctx.translate(w.x + (i + 0.5) * bw + shake, w.y + w.h / 2 + 800 * fall * fall);
    ctx.rotate(((i % 2 ? 1 : -1) * fall * (1 + i * 0.3)) / 1);
    ctx.globalAlpha = 1 - clamp((age - 0.8) / 0.6);
    s.assets.sandstone(ctx, -bw / 2, -w.h / 2, bw, w.h, true);
    ctx.strokeStyle = '#4a3b22';
    ctx.lineWidth = 1 + tomb.crack * 2;
    ctx.beginPath();
    ctx.moveTo(-bw * 0.3, -w.h / 2);
    ctx.lineTo(-4, -2);
    ctx.lineTo(bw * 0.12, 3);
    ctx.lineTo(bw * 0.05, w.h / 2);
    ctx.stroke();
    ctx.restore();
  }
}
function drawGallery(ctx, s) {
  const { tomb } = s;
  frieze(ctx, s, 850, LEFT, G.sawWall.x);
  column(ctx, s, 1255 - 95, 884, G.floor);
  column(ctx, s, 1455, 884, G.floor);
  // Light on the left invites; the passage on the right stays dark.
  const lit = ctx.createRadialGradient(807, 1010, 10, 807, 1010, 190);
  lit.addColorStop(0, `rgba(255, 224, 150, ${0.3 * tomb.stairs})`);
  lit.addColorStop(1, 'rgba(255, 224, 150, 0)');
  ctx.fillStyle = lit;
  ctx.fillRect(LEFT, 820, 270, 380);
  door(ctx, s, G.door);
  door(ctx, s, G.upperDoor);
  stone(ctx, s, G.landing);
  for (const step of tomb.steps) stone(ctx, s, step);
  drawSawGate(ctx, s);
  drawPedestal(ctx, s);
  drawGalleryFloor(ctx, s);
  drawPots(ctx, s, 'gallery');
}
function drawChest(ctx, s) {
  const { chest } = s.tomb;
  if (chest.state === 'hidden') return;
  const r = C.chest,
    rise = chest.state === 'rise' ? clamp(chest.t / CHEST_TIMES.rise) : 1,
    gone = chest.solved ? clamp((chest.t - 0.2) / 0.8) : 0,
    open = chest.spread;
  if (gone < 1) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x - 30, r.y - 60, r.w + 60, C.floor - r.y + 60);
    ctx.clip();
    ctx.translate(r.x, r.y + (1 - rise + gone) * (r.h + 40));
    ctx.fillStyle = '#5a3a1e';
    ctx.fillRect(0, 14, r.w, r.h - 14);
    ctx.fillStyle = '#d5a94c';
    for (const x of [0, r.w / 2 - 5, r.w - 7])
      ctx.fillRect(x, 14, x === r.w / 2 - 5 ? 10 : 7, r.h - 14);
    ctx.fillRect(0, r.h - 6, r.w, 6);
    if (open > 0) {
      ctx.fillStyle = '#ffe7a3';
      ctx.globalAlpha = 0.8;
      ctx.fillRect(4, 10, r.w - 8, 5);
      ctx.globalAlpha = 1;
    }
    ctx.translate(0, 14);
    ctx.scale(1, 1 - open * 0.45);
    ctx.translate(0, -open * 16);
    ctx.fillStyle = '#6f4826';
    ctx.beginPath();
    ctx.roundRect(-2, -18, r.w + 4, 18, [9, 9, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#d5a94c';
    ctx.fillRect(-2, -4, r.w + 4, 4);
    s.assets.glyph(ctx, r.w / 2, -9, 'sun', '#ffe7a3', 14);
    ctx.restore();
  }
  if (open <= 0) return;
  const near = s.players.map((p) => chest.near(p));
  const { wall } = s.tomb;
  wall.order.forEach((id, i) => {
    const item = GEMS[id];
    if (chest.solved && (i === wall.truth || gone === 1)) return;
    const out = wall.out[i];
    const x = r.x + r.w / 2 + (C.gems[i] - r.x - r.w / 2) * open,
      bob = s.motion?.matches ? 0 : Math.sin(s.time * 2 + i) * 4,
      y = r.y + (C.gemY - r.y) * open - Math.sin(open * Math.PI) * 50 + bob * open;
    ctx.save();
    ctx.globalAlpha = (chest.solved ? 1 - gone : 1) * (out ? 0.8 : 1);
    ctx.shadowColor = item.color;
    ctx.shadowBlur = out ? 0 : near.includes(i) ? 26 : 10;
    drawGem(
      ctx,
      x,
      y,
      out ? 12 : 15 + near.filter((n) => n === i).length * 2,
      out ? { color: '#5d5348', light: '#857a6c' } : item,
    );
    ctx.restore();
    if (out && open === 1) {
      ctx.strokeStyle = '#d8563f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 11, y - 11);
      ctx.lineTo(x + 11, y + 11);
      ctx.moveTo(x + 11, y - 11);
      ctx.lineTo(x - 11, y + 11);
      ctx.stroke();
    }
    // One mark per player who stands at this gem.
    near.forEach((n, id) => {
      if (n !== i) return;
      ctx.fillStyle = id ? '#ffd18c' : '#8de4ef';
      ctx.fillRect(x + (id ? 3 : -15), y + 26, 12, 3);
    });
  });
}
function drawExit(ctx, s) {
  const { chest } = s.tomb;
  if (!chest.solved || chest.t < 0.3) return;
  const r = C.exit;
  ctx.save();
  ctx.globalAlpha = clamp((chest.t - 0.3) / 0.5);
  door(ctx, s, r);
  ctx.globalAlpha = clamp((chest.t - 1) / 0.5);
  for (let i = 0; i < 3; i++)
    chamberStone(ctx, s, {
      x: r.x - 6 - i * 10,
      y: r.y + r.h + i * 21,
      w: r.w + 12 + i * 20,
      h: 21,
    });
  ctx.restore();
}
function drawChamber(ctx, s) {
  const r = C.image;
  ctx.fillStyle = '#2a1a0c';
  ctx.fillRect(r.x, r.y + 20, r.w, r.h - 20);
  drawTombImage(ctx, 'chamber', r.x, r.y, r.w, r.h);
  const flicker = s.motion?.matches ? 0 : Math.sin(s.time * 9) * 5 + Math.sin(s.time * 23) * 3;
  for (const x of [856, 1786]) {
    const glow = ctx.createRadialGradient(x, 1590, 4, x, 1590, 150 + flicker);
    glow.addColorStop(0, '#ffb45048');
    glow.addColorStop(1, '#ff9a3000');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 170, 1420, 340, 340);
  }
  drawExit(ctx, s);
  for (const ledge of C.ledges) chamberStone(ctx, s, ledge);
  drawPlates(ctx, s);
  drawPots(ctx, s, 'chamber');
  drawMummy(ctx, s);
  drawTrapsBehind(ctx, s);
  drawGauntletItem(ctx, s);
  drawChest(ctx, s);
}
// Hidden behind the statue until the altar came down on it.
function drawLevel2Door(ctx, s) {
  const r = T.doors.level2,
    x = r.x + r.w / 2,
    glow = ctx.createRadialGradient(x, r.y + 60, 10, x, r.y + 60, 170);
  glow.addColorStop(0, '#8dffa0c0');
  glow.addColorStop(1, '#7be08a00');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 170, r.y - 110, 340, 340);
  door(ctx, s, r);
  const leaves = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  leaves.addColorStop(0, '#2f7a4433');
  leaves.addColorStop(1, '#8dffa0b0');
  ctx.fillStyle = leaves;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  s.assets.sandstone(ctx, x - 56, r.y - 120, 112, 28, true);
  ctx.strokeStyle = '#5e4a2a';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 56, r.y - 120, 112, 28);
  ctx.fillStyle = '#3a2410';
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LEVEL 2', x, r.y - 105);
}
function drawTerrace(ctx, s) {
  frieze(ctx, s, 380, 860, 1780);
  for (const x of [1180, 1460]) column(ctx, s, x, 414, T.floor);
  if (s.tomb.droppedAt === null) {
    s.assets.sandstone(ctx, 1262, T.floor - 15, 116, 15, true);
    s.assets.anubis(ctx, 1320, T.floor - 15, 130, 230);
  } else drawLevel2Door(ctx, s);
  drawShaft(ctx, s);
  door(ctx, s, T.doors.left);
  door(ctx, s, T.doors.chamber);
  door(ctx, s, T.doors.top);
  s.assets.sandstone(ctx, LEFT - 20, T.floor, RIGHT - LEFT + 40, 24, true);
  drawSawBar(ctx, s, s.tomb.bar);
  drawPots(ctx, s, 'terrace');
  drawFallingAltar(ctx, s);
}
export function drawTomb(ctx, s) {
  if (!s.tomb?.active) return;
  ctx.save();
  if (s.tomb.fallen && inView(s, C.image.y, C.image.y + C.image.h)) drawChamber(ctx, s);
  if (inView(s, 780, G.floor + 40)) drawGallery(ctx, s);
  if (inView(s, 140, T.floor + 40)) drawTerrace(ctx, s);
  ctx.restore();
}
// Over the players: the staff in the hand, its light, and everything that flies.
export function drawTombFront(ctx, s) {
  const { tomb } = s;
  if (!tomb.active) return;
  const p = s.players[tomb.staff.owner];
  if (p && tomb.playerOpacity > 0 && !s.respawns[p.id]?.active) {
    const age = s.time - tomb.staff.flashAt,
      firing = clamp(1 - age / 0.3);
    ctx.save();
    ctx.globalAlpha = tomb.playerOpacity;
    ctx.translate(p.x + p.w / 2 + p.facing * 13, p.y + p.h - 2);
    ctx.scale(p.facing, 1);
    ctx.translate(0, -26);
    ctx.rotate(0.1 + firing * 0.75);
    ctx.translate(0, 26);
    drawStaffImage(ctx, STAFF_HEIGHT);
    ctx.restore();
  }
  drawRoaches(ctx, s);
  drawRiddleFront(ctx, s);
  for (const shot of tomb.staff.shots) {
    const x = shot.x + 5,
      y = shot.y + 5,
      glow = ctx.createRadialGradient(x, y, 1, x, y, 20);
    glow.addColorStop(0, '#fffbe0');
    glow.addColorStop(0.3, '#ffd257cc');
    glow.addColorStop(1, '#ffb02f00');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 20, y - 20, 40, 40);
  }
  if (tomb.saw.hits > 0 && s.time - tomb.saw.hitAt < 0.35 && tomb.saw.hits <= SAW_HITS) {
    const t = (s.time - tomb.saw.hitAt) / 0.35;
    ctx.fillStyle = `rgba(255, 220, 130, ${1 - t})`;
    for (let i = 0; i < 12; i++) {
      const a = Math.PI * 0.6 + (i / 12) * Math.PI * 0.8;
      ctx.fillRect(G.saw.x - 40 + Math.cos(a) * t * 60, G.saw.y + Math.sin(a) * t * 60, 3, 3);
    }
  }
  if (tomb.fallen) drawMummyEffects(ctx, s);
}
export function drawTombOverlay(ctx, s) {
  const { tomb } = s;
  if (tomb.area === 'chamber' && !tomb.passage) {
    drawMummyHealth(ctx, tomb.boss);
    drawRiddleOverlay(ctx, s);
  }
  drawOpenNote(ctx, s);
  drawFinale(ctx, s);
}
