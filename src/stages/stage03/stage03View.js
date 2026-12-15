import {
  WORLD,
  ENTRANCE as E,
  COUNTERWEIGHT as C,
  SOLAR as S,
  SECRET as G,
  TITLES,
} from './stage03Layout.js';
import { egyptAssets, polygon } from './egyptAssets.js';
import { drawStaff, templeBand } from './templeMechanismView.js';
import { drawAncientAtmosphere } from './ancientAtmosphere.js';
export function drawExterior(ctx, time = 0, assets = egyptAssets) {
  const sky = ctx.createLinearGradient(0, 0, 0, 660);
  sky.addColorStop(0, '#1c263d');
  sky.addColorStop(0.55, '#a25a4a');
  sky.addColorStop(1, '#e1ac6c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1200, 660);
  ctx.fillStyle = '#ffdaa0';
  ctx.beginPath();
  ctx.arc(245, 245, 65, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++)
    polygon(
      ctx,
      [
        [i * 400 - 100, 580],
        [i * 400 + 160, 250 + i * 40],
        [i * 400 + 450, 580],
      ],
      i % 2 ? '#9b7956' : '#b28b60',
    );
  assets.pyramid(ctx);
  for (const x of [70, 400]) {
    assets.sandstone(ctx, x, 440, 35, 140);
    assets.sandstone(ctx, x - 7, 420, 130, 25);
    assets.glyph(ctx, x + 17, 470, 'eye');
  }
  polygon(
    ctx,
    [
      [0, 570],
      [200, 530],
      [530, 570],
      [800, 540],
      [1200, 580],
      [1200, 660],
      [0, 660],
    ],
    '#cba56d',
  );
  for (let i = 0; i < 50; i++) {
    ctx.fillStyle = '#f5d39955';
    ctx.fillRect((i * 127 + time * 17) % 1200, 460 + ((i * 31) % 190), 5, 1);
  }
}
function saw(ctx, b, time) {
  ctx.save();
  ctx.strokeStyle = '#493d29';
  ctx.lineWidth = 8;
  ctx.beginPath();
  if (b.axis === 'y') {
    ctx.moveTo(b.x, b.base - b.range - 40);
    ctx.lineTo(b.x, b.base + b.range + 40);
  } else {
    ctx.moveTo(b.base - b.range - 40, b.y);
    ctx.lineTo(b.base + b.range + 40, b.y);
  }
  ctx.stroke();
  ctx.strokeStyle = '#dfbd67';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.translate(b.x, b.y);
  ctx.rotate(time * 3);
  let points = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2,
      r = i % 3 ? b.r - 7 : b.r;
    points.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  polygon(ctx, points, '#c7c7bb', '#eae5c5');
  ctx.fillStyle = '#3c4d51';
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (b.frozenUntil > time) {
    ctx.strokeStyle = b.frozenUntil - time < 1.3 ? '#ffe9a7' : '#6ce2ec';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(
      b.x,
      b.y,
      b.r + 6,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * Math.min(1, (b.frozenUntil - time) / 7),
    );
    ctx.stroke();
  }
}
export function drawEgypt(ctx, s) {
  const a = s.assets,
    t = s.motion?.matches ? 0 : s.time;
  ctx.fillStyle = '#151511';
  ctx.fillRect(-500, -500, 2200, 4000);
  ctx.save();
  ctx.translate(0, WORLD.ground - 580);
  drawExterior(ctx, t, a);
  ctx.restore();
  polygon(
    ctx,
    [
      [30, 2830],
      [190, 1400],
      [440, 550],
      [760, 550],
      [1110, 1400],
      [1190, 2830],
    ],
    '#3a3023',
    '#78643e',
  );
  for (let y = 750; y < 2800; y += 240) {
    const inset = Math.max(55, (2800 - y) * 0.08);
    a.sandstone(ctx, inset, y, 1200 - inset * 2, 225);
    ctx.fillStyle = '#181b1bb0';
    ctx.fillRect(inset, y, 1200 - inset * 2, 225);
    for (let x = inset + 45; x < 1150 - inset; x += 210) {
      ctx.fillStyle = '#101d22';
      ctx.beginPath();
      ctx.roundRect(x, y + 30, 85, 195, [40, 40, 0, 0]);
      ctx.fill();
      a.torch(ctx, x + 105, y + 80, t + x);
      a.glyph(ctx, x + 42, y + 20, ['eye', 'wave', 'sun'][Math.floor(x) % 3], '#9c8850');
    }
  }
  for (const b of s.solids) {
    if (b.y < 0 || b.h > 600) continue;
    a.sandstone(ctx, b.x, b.y, b.w, b.h, true);
    if (b.h < 80) templeBand(ctx, b.x, b.y + b.h - 10, b.w);
  }
  a.sandstone(ctx, E.bench.x, E.bench.y + 15, 70, 45);
  a.glyph(ctx, E.clue.x + 20, E.clue.y + 15, 'eye', '#9edcda');
  if (!s.entrance.done) {
    a.sandstone(ctx, 1050, 2880 - s.entrance.progress * 150, 120, 120);
    ctx.strokeStyle = '#bfab6e';
    ctx.lineWidth = 5;
    for (const x of [1065, 1140]) {
      ctx.beginPath();
      ctx.moveTo(x, 2890 - s.entrance.progress * 150);
      ctx.lineTo(x, 2720);
      ctx.lineTo(868, 2720);
      ctx.lineTo(868, 2945);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = '#c9ac67';
  ctx.lineWidth = 6;
  for (const p of [E.winch, C.winch, C.latch, G.wheel]) {
    ctx.beginPath();
    ctx.arc(p.x + p.w / 2, p.y + 25, 22, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const x of [440, 520]) {
    ctx.beginPath();
    ctx.moveTo(x, 2180);
    ctx.lineTo(x, s.counterweight.liftY);
    ctx.stroke();
  }
  if (!s.solar.done) {
    const b = S.curseGate;
    ctx.fillStyle = '#153e45';
    ctx.fillRect(b.x + 5, b.y + 5, b.w - 10, b.h - 10);
    for (let i = 0; i < 5; i++) a.glyph(ctx, b.x + 30 + i * 55, b.y + 18, 'ankh', '#c9a95e', 22);
  }
  a.sandstone(ctx, S.coffin.x, S.coffin.y, 85, 145);
  a.glyph(ctx, S.coffin.x + 42, S.coffin.y + 40, 'ankh', '#c6a960', 32);
  if (s.solar.awakeAt !== null) {
    const age = s.time - s.solar.awakeAt,
      returning = s.solar.done ? Math.min(1, (s.time - s.taskTimes[2]) / 3) : 0;
    const opening = Math.min(1, age / 3) * (1 - returning);
    ctx.save();
    ctx.translate(
      S.coffin.x + opening * 55 + Math.sin(age * 40) * Math.max(0, 1 - age / 4) * 3,
      S.coffin.y,
    );
    ctx.rotate(opening * 0.12);
    a.sandstone(ctx, 0, 0, 83, 145);
    ctx.restore();
    if (age > 1.3) {
      ctx.save();
      ctx.globalAlpha = (1 - returning) * Math.min(1, (age - 1.3) / 2);
      const x = s.solar.mummy.x + (S.coffin.x - s.solar.mummy.x) * returning,
        y = 1624 + (1 - Math.min(1, (age - 1.3) / 2)) * 45;
      ctx.fillStyle = '#ccc3a0';
      ctx.beginPath();
      ctx.roundRect(x, y, 28, 56, 9);
      ctx.fill();
      ctx.strokeStyle = '#8c856a';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(x, y + 8 + i * 6);
        ctx.lineTo(x + 28, y + 4 + i * 6);
        ctx.stroke();
      }
      ctx.fillStyle = '#65edb1';
      ctx.fillRect(x + 5, y + 11, 5, 3);
      ctx.fillRect(x + 18, y + 11, 5, 3);
      ctx.restore();
    }
  }
  a.sandstone(ctx, S.altar.x - 12, S.altar.y + 15, 85, 45);
  a.glyph(ctx, S.clue.x + 20, S.clue.y + 15, 'eye', '#78e6de');
  if (s.staff.owner === null) drawStaff(ctx, S.staff.x + 20, S.staff.y + 20, t);
  if (s.staff.owner !== null) {
    const p = s.players[s.staff.owner];
    drawStaff(ctx, p.x + (p.facing > 0 ? 32 : -4), p.y + 20, t, 0.65);
  }
  for (const shot of s.staff.shots) {
    ctx.save();
    ctx.shadowColor = '#ffe098';
    ctx.shadowBlur = 15;
    ctx.fillStyle = '#fff0b0';
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const b of s.floors?.saws ?? []) saw(ctx, b, s.time);
  if (
    !s.solar.done &&
    s.staff.owner !== null &&
    s.time > (s.solar.wardUntil ?? 0) &&
    s.time % 4 > 2.4
  ) {
    ctx.fillStyle = s.time % 4 > 3.1 ? '#e1cf9f' : '#9b6d36';
    for (let x = 580; x < 1020; x += 22)
      polygon(
        ctx,
        [
          [x, 1680],
          [x + 8, s.time % 4 > 3.1 ? 1655 : 1676],
          [x + 16, 1680],
        ],
        ctx.fillStyle,
      );
  }
  S.relics.forEach((r, i) => {
    if (!s.solar.relics[i])
      a.glyph(ctx, r.x + 15, r.y + 20, ['scarab', 'ankh', 'eye'][i], '#f4d36b', 26);
  });
  if (!s.secret.done) {
    const x = 545,
      y = 1910 - Math.sin(t * 2) * 4;
    ctx.save();
    ctx.shadowColor = '#f5cb6c';
    ctx.shadowBlur = 22;
    polygon(
      ctx,
      [
        [x, y - 15],
        [x + 13, y],
        [x, y + 18],
        [x - 13, y],
      ],
      '#f6d26d',
      '#fff3c2',
    );
    ctx.restore();
    for (const xx of [515, 570]) {
      ctx.strokeStyle = s.secret.energized ? '#92e8d8' : '#a48b5a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(xx + s.secret.release * (xx < 500 ? -10 : 10), 1880);
      ctx.lineTo(xx, 1940);
      ctx.stroke();
    }
    a.glyph(ctx, 488, 1888, 'eye', s.secret.energized ? '#b9fff0' : '#736b47', 15);
  }
  ctx.fillStyle = '#c8ad68';
  ctx.font = '16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('THE CURSE OF THE PHARAOH', 580, 1460);
  ctx.fillText('THE GATE BETWEEN WORLDS', 650, 535);
  a.sandstone(ctx, 550, 700, 110, 60);
  for (const [i, col] of ['#6cddff', '#78e7a5', '#f1cb63'].entries()) {
    polygon(
      ctx,
      [
        [580 + i * 28, 705],
        [590 + i * 28, 720],
        [580 + i * 28, 735],
        [570 + i * 28, 720],
      ],
      s.session.gems[['blue', 'green', 'gold'][i]] ? col : '#263539',
      col,
    );
  }
  if (s.chamber.panel?.solved) {
    ctx.strokeStyle = '#e7d389';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(600, 680, 38 + i * 16, t * 0.3 + i, Math.PI * 2 + t * 0.3 + i);
      ctx.stroke();
    }
    if (s.chamber.unlockedAt !== null) {
      for (const x of [580, 608, 636]) {
        ctx.beginPath();
        ctx.moveTo(x, 720);
        ctx.lineTo(842, 695);
        ctx.stroke();
      }
    }
  }
  for (const p of [
    { x: 940, y: 630, col: '#70d7f0' },
    { x: 810, y: 630, col: s.chamber.unlockedAt !== null ? '#ffe08c' : '#483e28' },
  ]) {
    a.sandstone(ctx, p.x - 8, p.y - 12, 80, 142);
    ctx.strokeStyle = p.col;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(p.x + 32, p.y + 65, 26, 60, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#eed59a88';
  for (let i = 0; i < 150; i++) {
    const y = 700 + ((i * 113 + t * 6) % 2200),
      x = 100 + ((i * 173 + t * 4) % 1000);
    ctx.fillRect(x, y, 1, 1);
  }

  for (const [i, p] of E.parts.entries()) {
    if (s.entrance.delivered[i]) continue;
    const q = s.entrance.carrier === i ? s.players[1] : p;
    const x = q.x + 17,
      y = s.entrance.carrier === i ? q.y + 22 : p.y + 20;
    ctx.save();
    ctx.translate(x, y);
    const shape = [];
    for (let j = 0; j < 20; j++) {
      const ang = (j / 20) * Math.PI * 2,
        rad = i === 0 ? (j % 2 ? 14 : 20) : 17;
      shape.push([Math.cos(ang) * rad, Math.sin(ang) * rad]);
    }
    polygon(ctx, shape, i === 1 ? '#95886b' : '#b99a50', '#ecd591');
    a.glyph(ctx, 0, 0, ['eye', 'sun', 'wave'][i], '#153b42', 16);
    ctx.restore();
  }
  if (s.entrance.repaired)
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(795 + i * 22, 2950);
      ctx.rotate(s.entrance.progress * s.time * (i % 2 ? -1 : 1));
      ctx.strokeStyle = '#e3c36f';
      ctx.lineWidth = 4;
      ctx.strokeRect(-9, -9, 18, 18);
      ctx.restore();
    }
  if (s.staff.activatedAt !== undefined && s.time - s.staff.activatedAt < 2) {
    const p = s.players[0];
    ctx.fillStyle = '#ffe2a3';
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + s.time;
      ctx.fillRect(p.x + 14 + Math.cos(ang) * 38, p.y + 22 + Math.sin(ang) * 44, 2, 2);
    }
  }
  if (s.floors.wall) {
    const b = s.floors.wall;
    a.sandstone(ctx, b.x, b.y, b.w, b.h);
    a.glyph(ctx, b.x + 15, b.y + 24, 'ankh', b.y < 1200 ? '#99ece2' : '#bdb180', 18);
    ctx.strokeStyle = '#96764a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(850, 1220);
    ctx.lineTo(950, 1220);
    ctx.stroke();
  }
  if (s.floors.stone) {
    const b = s.floors.stone;
    a.sandstone(ctx, b.x, b.y, b.w, b.h);
  }
  if (s.time % 5 > 2.8 && s.time % 5 < 3.5) {
    ctx.fillStyle = '#e4c990';
    for (let i = 0; i < 9; i++) ctx.fillRect(522 + i * 4, 1310 + ((t * 80 + i * 31) % 350), 2, 4);
  }
  if (s.staff.owner !== null && s.players[0].y > 1200 && s.players[0].y < 1800)
    a.glyph(ctx, 505, 1615, 'sun', (s.solar.wardUntil ?? 0) > s.time ? '#8ce5db' : '#ae975e', 24);
  if (
    !s.secret.discovered &&
    s.staff.owner !== null &&
    Math.hypot(s.players[0].x - G.seal.x, s.players[0].y - G.seal.y) < 200
  )
    a.glyph(
      ctx,
      G.seal.x + 12,
      G.seal.y + 12,
      'eye',
      s.secret.reveal > 0 ? '#8befe4' : '#7c7954',
      17,
    );
  if (s.secret.discoveredAt !== undefined && s.time - s.secret.discoveredAt < 1) {
    ctx.save();
    ctx.translate(150, 1680);
    ctx.rotate(Math.min(1, s.time - s.secret.discoveredAt) * 1.5);
    a.sandstone(ctx, 0, 0, 180, 18);
    ctx.restore();
  }
  a.sandstone(ctx, 320, 430, 700, 330);
  ctx.fillStyle = '#0a1a1eaa';
  ctx.fillRect(320, 430, 700, 330);
  if (a.statue) {
    a.statue(ctx, 350, 760, 1.7);
    a.statue(ctx, 1010, 760, 1.7);
  }
  ctx.fillStyle = '#183f45';
  ctx.strokeStyle = '#c8ad65';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(600, 560, 76, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  a.glyph(ctx, 600, 560, 'eye', '#e7c875', 90);
  for (const x of [430, 770])
    polygon(
      ctx,
      [
        [x, 450],
        [x + 10, 450],
        [x + 90, 760],
        [x - 60, 760],
      ],
      '#e4c78418',
    );
  a.sandstone(ctx, 550, 700, 110, 60);
  for (let i = 0; i < 3; i++) {
    const x = 580 + i * 28,
      owned = s.session.gems[['blue', 'green', 'gold'][i]],
      placed = s.chamber.panel?.parts[i]?.placed,
      col = ['#6cddff', '#78e7a5', '#f1cb63'][i];
    polygon(
      ctx,
      [
        [x, 705],
        [x + 10, 720],
        [x, 735],
        [x - 10, 720],
      ],
      placed ? col : '#243237',
      owned ? col : '#75674a',
    );
  }
  for (const p of [
    { x: 940, y: 630, col: '#70d7f0' },
    { x: 810, y: 630, col: s.chamber.unlockedAt !== null ? '#ffe08c' : '#483e28' },
  ]) {
    a.sandstone(ctx, p.x - 8, p.y - 12, 80, 142);
    ctx.strokeStyle = p.col;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(p.x + 32, p.y + 65, 26, 60, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (s.chamber.unlockedAt !== null) {
    ctx.strokeStyle = '#f1d48b';
    ctx.lineWidth = 3;
    for (const x of [580, 608, 636]) {
      ctx.beginPath();
      ctx.moveTo(x, 720);
      ctx.lineTo(842, 695);
      ctx.stroke();
    }
  }
  polygon(
    ctx,
    [
      [0, 3000],
      [150, 1680],
      [300, 760],
      [450, 430],
      [0, 430],
    ],
    '#171b17',
  );
  polygon(
    ctx,
    [
      [1200, 3000],
      [1170, 1680],
      [1100, 760],
      [750, 430],
      [1200, 430],
    ],
    '#171b17',
  );
  drawAncientAtmosphere(ctx, s);
  if (s.autoplay?.active) {
    ctx.fillStyle = '#d9bf76';
    ctx.font = '13px monospace';
    ctx.fillText(s.autoplay.label, 600, s.players[0].y - 35);
  }
}
export const areaTitle = (s) => TITLES[s.room];
