import { polygon } from '../egyptAssets.js';
import { MIDDLE, SPIKES, TRAPS, WARNING } from './gemTraps.js';
import { drawFallingStones, drawScarabs, drawTrapWarning } from './trapHazardsView.js';
import { drawHangingStone } from './hangingStoneView.js';
import { drawGauntlet, gauntletHand } from './gauntletView.js';
import { drawGem } from './gemView.js';
import { GEMS, RIDDLE } from './riddle.js';
import { SAW_BAR } from './sawBar.js';
import { CHAMBER as C, LEFT, RIGHT } from './tombLayout.js';

const clamp = (v) => Math.max(0, Math.min(1, v));
function wrapWords(ctx, text, width) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const next = (lines.at(-1) + ' ' + word).trim();
    if (lines.at(-1) && ctx.measureText(next).width > width) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}
function cross(ctx, x, y, r) {
  ctx.strokeStyle = '#ff6a4d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - r, y - r);
  ctx.lineTo(x + r, y + r);
  ctx.moveTo(x + r, y - r);
  ctx.lineTo(x - r, y + r);
  ctx.stroke();
}
function mystery(ctx, x, y) {
  ctx.strokeStyle = '#ffe08a';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffe08a';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('?', x, y + 1);
}
// The same clue as a picture, around (x, y) and about 84 wide.
function drawClue(ctx, clue, x, y) {
  const slots = { inner: [1, 2, 3], offCenter: [0, 1, 3, 4], edge: [0, 4] }[clue.kind];
  if (slots) {
    for (let i = 0; i < 5; i++) {
      const cx = x + (i - 2) * 17,
        good = slots.includes(i);
      ctx.fillStyle = good ? '#ffe08a' : '#6b5232';
      ctx.beginPath();
      ctx.arc(cx, y, 6, 0, Math.PI * 2);
      ctx.fill();
      if (!good) cross(ctx, cx, y, 6);
    }
    return;
  }
  if (clue.kind === 'not') {
    clue.gems.forEach((gem, i) => {
      const cx = x + (i ? 20 : -20);
      drawGem(ctx, cx, y, 12, GEMS[gem]);
      cross(ctx, cx, y, 12);
    });
    return;
  }
  const gem = GEMS[clue.gems[0]],
    shift = { left: 15, right: -15 }[clue.kind] ?? 0;
  drawGem(ctx, x + shift, y, 12, gem);
  if (clue.kind === 'left' || clue.kind === 'right') mystery(ctx, x - shift, y);
  else
    for (const dx of [-29, 29]) {
      if (clue.kind === 'beside') mystery(ctx, x + dx, y);
      else cross(ctx, x + dx, y, 8);
    }
}
export function drawPlates(ctx, s) {
  const { chest, wall } = s.tomb;
  if (chest.state === 'hidden' || chest.solved) return;
  const appear = chest.state === 'rise' ? clamp(chest.t / 0.7) : 1;
  ctx.save();
  ctx.globalAlpha = appear;
  C.plates.forEach((r, i) => {
    const lit = wall.lit[i],
      lift = wall.lift[i];
    ctx.fillStyle = '#3a1f0d';
    ctx.fillRect(r.x - 6, r.y - 6, r.w + 12, r.h + 12);
    ctx.fillStyle = '#c08a3e';
    ctx.fillRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
    ctx.fillStyle = lit ? '#3b220f' : '#2a190d';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    if (lit) {
      const glow = ctx.createRadialGradient(
        r.x + r.w / 2,
        r.y + r.h / 2,
        8,
        r.x + r.w / 2,
        r.y + r.h / 2,
        130,
      );
      glow.addColorStop(0, '#ffcf6a66');
      glow.addColorStop(1, '#ffcf6a00');
      ctx.fillStyle = glow;
      ctx.fillRect(r.x - 40, r.y - 60, r.w + 80, r.h + 120);
      ctx.fillStyle = '#ffeec0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawClue(ctx, wall.clues[i], r.x + 50, r.y + r.h / 2);
      ctx.fillStyle = '#ffeec0';
      ctx.font = '600 17px Georgia, serif';
      const lines = wrapWords(ctx, wall.clues[i].text, r.w - 108);
      lines.forEach((line, n) =>
        ctx.fillText(
          line,
          r.x + 98 + (r.w - 106) / 2,
          r.y + r.h / 2 + (n - (lines.length - 1) / 2) * 21,
        ),
      );
    } else {
      // Dark signs: something is written here, but not readable without light.
      for (let n = 0; n < 6; n++)
        s.assets.glyph(
          ctx,
          r.x + 30 + n * 36,
          r.y + r.h / 2,
          ['eye', 'wave', 'ankh', 'scarab', 'sun', 'wave'][(n + i * 2) % 6],
          '#7d5a30',
          22,
        );
    }
    if (C.plates[i].stone && lift < 1) {
      const p = s.players[s.tomb.gauntletOwner],
        away = p ? Math.abs(p.x + p.w / 2 - r.x - r.w / 2) : Infinity;
      drawHangingStone(ctx, s, i, lift, wall.holding === i, clamp(1.8 - away / 130));
    }
  });
  ctx.restore();
}
export function drawGauntletItem(ctx, s) {
  const { gauntlet, gauntletOwner } = s.tomb;
  if (!gauntlet || gauntletOwner !== null) return;
  const x = gauntlet.x + gauntlet.w / 2,
    y = gauntlet.y + 4 + (s.motion?.matches ? 0 : Math.sin(s.time * 2.4) * 3);
  const glow = ctx.createRadialGradient(x, y, 3, x, y, 55);
  glow.addColorStop(0, '#4ff0dc77');
  glow.addColorStop(1, '#4ff0dc00');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 55, y - 55, 110, 110);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.35);
  drawGauntlet(ctx, 1.35);
  ctx.restore();
}
export function drawSawBar(ctx, s, bar) {
  const { radius: R } = SAW_BAR;
  ctx.save();
  // The groove it rolls through.
  ctx.fillStyle = '#120d08';
  ctx.fillRect(bar.from - 22, bar.floor, bar.to - bar.from + 44, 7);
  ctx.fillStyle = '#d5a94c88';
  ctx.fillRect(bar.from - 22, bar.floor + 7, bar.to - bar.from + 44, 2);
  const age = bar.brokenAt === null ? 0 : s.time - bar.brokenAt;
  if (age > 4) {
    ctx.restore();
    return;
  }
  const shake = s.time - bar.hitAt < 0.25 ? Math.sin(s.time * 90) * 3 : 0,
    spin = s.motion?.matches ? 0 : (bar.x / R) * 1.6;
  ctx.globalAlpha *= 1 - clamp((age - 3) / 1);
  if (!age) {
    // The rod points into the picture, so the blades stand one behind the other.
    ctx.strokeStyle = '#5b6468';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(bar.x + shake - 16, bar.y + 5);
    ctx.lineTo(bar.x + shake + 18, bar.y - 8);
    ctx.stroke();
  }
  for (let i = 3; i >= 0; i--) {
    const fall = Math.min(age, 0.5 + i * 0.07),
      vx = [-130, -45, 60, 140][i];
    ctx.save();
    ctx.translate(
      bar.x + shake + (i - 1.5) * 8 + vx * fall,
      Math.min(bar.floor - 4, bar.y - (i - 1.5) * 3 - 210 * fall + 520 * fall * fall),
    );
    ctx.rotate(spin + i * 0.35 + fall * 8);
    const teeth = [];
    for (let n = 0; n < 24; n++) {
      const a = (n / 24) * Math.PI * 2 + (n % 2 ? 0.1 : 0),
        r = n % 2 ? R - 7 : R;
      teeth.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    ctx.lineWidth = 1;
    polygon(ctx, teeth, ['#7d898c', '#677276', '#535d61', '#444d51'][i], '#1b2022');
    ctx.fillStyle = '#c69a45';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (s.time - bar.hitAt < 0.3) {
    const t = (s.time - bar.hitAt) / 0.3;
    ctx.fillStyle = `rgba(255, 220, 130, ${1 - t})`;
    for (let i = 0; i < 10; i++)
      ctx.fillRect(bar.x + Math.cos(i * 0.63) * t * 46, bar.y - Math.sin(i * 0.33) * t * 46, 3, 3);
  }
  ctx.restore();
}
function drawSpikes(ctx, traps) {
  for (let i = 0; LEFT + i * SPIKES.width < RIGHT; i++) {
    const { warn, up } = traps.spikes(i),
      x = LEFT + i * SPIKES.width;
    if (warn) {
      ctx.fillStyle = `rgba(255, 150, 50, ${0.35 + Math.sin(traps.t * 22) * 0.2})`;
      ctx.fillRect(x + 4, C.floor - 3, SPIKES.width - 8, 5);
    }
    if (!up && !warn) continue;
    const h = warn ? 6 : up * 52;
    for (let n = 0; n < 6; n++) {
      const sx = x + 8 + n * 15;
      ctx.lineWidth = 1;
      polygon(
        ctx,
        [
          [sx - 5, C.floor],
          [sx, C.floor - h - (n % 2) * h * 0.12],
          [sx + 5, C.floor],
        ],
        n % 2 ? '#3f4a50' : '#56636a',
        '#14191b',
      );
    }
  }
}
export function drawTrapsBehind(ctx, s) {
  const { traps } = s.tomb;
  if (traps.bar) drawSawBar(ctx, s, traps.bar);
  if (traps.kind === 'amber') drawSpikes(ctx, traps);
  if (traps.swarm) drawScarabs(ctx, s, traps.swarm);
}
function drawWave(ctx, s) {
  const { wave } = s.tomb.traps;
  if (!wave) return;
  const { x } = wave;
  ctx.save();
  if (wave.dir < 0) {
    ctx.translate(MIDDLE * 2, 0);
    ctx.scale(-1, 1);
  }
  ctx.beginPath();
  ctx.rect(LEFT - 20, 1300, RIGHT - LEFT + 40, C.floor - 1300 + 4);
  ctx.clip();
  const water = ctx.createLinearGradient(0, C.floor - 90, 0, C.floor);
  water.addColorStop(0, '#8fe6ffcc');
  water.addColorStop(1, '#1d6fb8d8');
  ctx.fillStyle = water;
  ctx.beginPath();
  ctx.moveTo(x - 520, C.floor + 4);
  for (let dx = -520; dx <= 0; dx += 20)
    ctx.lineTo(
      x + dx,
      C.floor - 74 * Math.pow(1 + dx / 520, 1.6) - Math.sin(dx * 0.05 + s.time * 9) * 5,
    );
  ctx.bezierCurveTo(x + 46, C.floor - 92, x + 74, C.floor - 58, x + 40, C.floor - 44);
  ctx.bezierCurveTo(x + 20, C.floor - 26, x + 30, C.floor - 8, x + 44, C.floor + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2fdffd9';
  for (let i = 0; i < 26; i++)
    ctx.fillRect(
      x + 40 - ((i * 37) % 150),
      C.floor - 78 + ((i * 23) % 60) + Math.sin(s.time * 14 + i) * 7,
      4,
      4,
    );
  ctx.restore();
}
function drawRay(ctx, time, from, to) {
  const wave = Math.sin(time * 30) * 1.5;
  for (const [width, color] of [
    [13, '#3b9dff44'],
    [6 + wave, '#5cc4ffcc'],
    [2, '#efffff'],
  ]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  }
}
// The gauntlet in the hand and its blue beam, plus what washes over the players.
export function drawRiddleFront(ctx, s) {
  const { tomb } = s,
    p = s.players[tomb.gauntletOwner];
  if (p && tomb.playerOpacity > 0 && !s.respawns[p.id]?.active) {
    const hand = gauntletHand(p),
      { holding, lift } = tomb.wall;
    ctx.save();
    ctx.globalAlpha = tomb.playerOpacity;
    let angle = 0.5;
    if (holding !== null && tomb.area === 'chamber') {
      const r = C.plates[holding],
        to = { x: r.x + r.w / 2, y: r.y + r.h - lift[holding] * (r.h + 10) };
      drawRay(ctx, s.time, { x: hand.x, y: hand.y - 6 }, to);
      angle = -1.35;
    } else if (tomb.beam.length > 0) {
      drawRay(ctx, s.time, hand, { x: hand.x + p.facing * tomb.beam.length, y: hand.y });
      angle = 0;
    }
    ctx.translate(hand.x, hand.y);
    ctx.scale(p.facing, 1);
    ctx.rotate(angle);
    drawGauntlet(ctx, 0.62);
    ctx.restore();
  }
  if (tomb.traps.kind === 'sapphire') drawWave(ctx, s);
  if (tomb.traps.kind === 'emerald' && !tomb.traps.warning) {
    ctx.strokeStyle = '#6fe08f';
    ctx.lineWidth = 2;
    for (const q of s.players)
      for (let i = 0; i < 3; i++) {
        const a = s.time * 5 + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(q.x + q.w / 2 + Math.cos(a) * 16, q.y - 10 + Math.sin(a) * 5, 4, a, a + 4.6);
        ctx.stroke();
      }
  }
}
function drawNight(ctx, s) {
  const { traps, staff } = s.tomb,
    alpha = Math.min(1, traps.t / 0.4, (TRAPS.amethyst.time - traps.t) / 0.5),
    carrier = s.camera.point(s.players[staff.owner]),
    x = carrier.x + carrier.w / 2,
    y = carrier.y + carrier.h / 2;
  const dark = ctx.createRadialGradient(x, y, 34, x, y, 170);
  dark.addColorStop(0, '#0a051400');
  dark.addColorStop(1, '#0a0514fa');
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, 1200, 660);
  // Only the eyes of the partner are left.
  const q = s.camera.point(s.players[1 - staff.owner]);
  if (Math.sin(traps.t * 2.7) > -0.93) {
    ctx.fillStyle = '#fff';
    for (const dx of [-4, 4]) ctx.fillRect(q.x + q.w / 2 + dx - 2, q.y + 12, 4, 4);
  }
  ctx.restore();
}
export function drawRiddleOverlay(ctx, s) {
  const { chest, traps } = s.tomb;
  if (traps.kind === 'amethyst') drawNight(ctx, s);
  if (traps.active) {
    drawTrapWarning(ctx, s);
    drawFallingStones(ctx, s);
  }
  if (!['open', 'shut'].includes(chest.state)) return;
  const lines = traps.active
    ? [
        TRAPS[traps.kind].text,
        ...(traps.heavy ? ['Alweer mis! Nu komt het plafond ook omlaag.'] : []),
      ]
    : RIDDLE;
  if (chest.state === 'shut' && !traps.active) return;
  ctx.save();
  ctx.globalAlpha = traps.active ? clamp((traps.t + WARNING) / 0.3) : clamp(chest.t / 0.5);
  ctx.fillStyle = traps.active ? '#3a1214f0' : '#2b1d0ff0';
  ctx.strokeStyle = '#d5a94c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(300, 60, 600, 68, 6);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#d5a94c55';
  ctx.strokeRect(307, 67, 586, 54);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f4dfac';
  ctx.font = '600 15px Georgia, serif';
  lines.forEach((line, i) => ctx.fillText(line, 600, 94 + (i - (lines.length - 1) / 2) * 24));
  ctx.restore();
}
