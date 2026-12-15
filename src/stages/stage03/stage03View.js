import {
  WORLD,
  TITLES,
  roomDoor,
  ELEVATION,
  COUNTERWEIGHT as C,
  SOLAR as S,
  SECRET as G,
  ENTRANCE as E,
} from './stage03Layout.js';
import { egyptAssets, polygon } from './egyptAssets.js';
import { trapState, gallerySaw } from './pyramidTraps.js';
import { drawSaw, templeBand } from './templeMechanismView.js';
import { CHAMBER } from './diamondChamber.js';

export function drawExterior(ctx, time = 0, assets = egyptAssets) {
  const sky = ctx.createLinearGradient(0, 0, 0, 580);
  sky.addColorStop(0, '#254256');
  sky.addColorStop(0.65, '#d99b66');
  sky.addColorStop(1, '#edc389');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1200, 660);
  ctx.fillStyle = '#ffe2a6';
  ctx.beginPath();
  ctx.arc(280, 190, 53, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++)
    polygon(
      ctx,
      [
        [i * 430 - 160, 530],
        [i * 430 + 170, 300 + i * 30],
        [i * 430 + 430, 530],
      ],
      i % 2 ? '#b58e65' : '#c69c72',
    );
  assets.pyramid(ctx);
  polygon(
    ctx,
    [
      [0, 548],
      [180, 510],
      [410, 551],
      [620, 535],
      [800, 580],
      [0, 580],
    ],
    '#d6b17a',
  );
  assets.sandstone(ctx, 0, 580, 1200, 80, true);
  for (const x of [740, 1000]) {
    assets.sandstone(ctx, x, 435, 26, 145);
    polygon(
      ctx,
      [
        [x, 435],
        [x + 13, 403],
        [x + 26, 435],
      ],
      '#d7ba80',
    );
    assets.glyph(ctx, x + 13, 470, 'eye');
  }
  for (let i = 0; i < 28; i++) {
    ctx.fillStyle = '#f9d99b66';
    ctx.fillRect((i * 73 + time * 15) % 1200, 590 + ((i * 19) % 60), 12, 1);
  }
}

export function drawEgypt(ctx, stage) {
  const door = roomDoor(stage.room);
  const assets = stage.assets ?? egyptAssets;
  const time = stage.motion?.matches ? 0 : stage.time;
  if (stage.room === 'exterior') drawExterior(ctx, time, assets);
  else {
    const bg = ctx.createLinearGradient(0, 0, 0, 660);
    bg.addColorStop(0, '#1b252b');
    bg.addColorStop(1, '#4e392b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    assets.sandstone(ctx, 0, 130, 1200, 450);
    ctx.fillStyle = '#101e27a8';
    ctx.fillRect(0, 130, 1200, 450);
    for (let i = 0; i < 4; i++) {
      const x = 180 + i * 245;
      ctx.fillStyle = '#111f27';
      ctx.beginPath();
      ctx.roundRect(x - 48, 210, 96, 370, [48, 48, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = '#c19a5e55';
      ctx.lineWidth = 5;
      ctx.stroke();
      polygon(
        ctx,
        [
          [x - 48, 580],
          [x, 510],
          [x + 48, 580],
        ],
        '#2a2a27',
      );
    }
    assets.sandstone(ctx, 0, 115, 1200, 30);
    for (let x = 15; x < 1200; x += 36) {
      ctx.fillStyle = x % 72 === 15 ? '#b69458' : '#325b62';
      ctx.fillRect(x, 121, 22, 17);
    }
    for (let i = 0; i < 5; i++) {
      const x = 70 + i * 245;
      assets.sandstone(ctx, x, 160, 40, 420);
      assets.sandstone(ctx, x - 10, 153, 60, 22, true);
      assets.sandstone(ctx, x - 10, 552, 60, 28, true);
      for (let j = 0; j < 4; j++)
        assets.glyph(ctx, x + 20, 215 + j * 62, ['eye', 'ankh', 'wave', 'sun'][j], '#a38857');
      assets.torch(ctx, x + 65, 300, time + i);
    }
    stage.solids.forEach((s) => assets.sandstone(ctx, s.x, s.y, s.w, s.h, true));
    stage.solids.filter((s) => s.h < 80).forEach((s) => templeBand(ctx, s.x, s.y + s.h - 12, s.w));
    for (const x of [70, 315, 560, 805, 1050]) {
      templeBand(ctx, x - 10, 174, 60);
      templeBand(ctx, x - 10, 540, 60);
    }
    if (assets.statue) {
      assets.statue(ctx, 205, 580, 0.9);
      if (stage.room === 'chamber') assets.statue(ctx, 775, 580, 1.35);
    }
    // Chipped blocks and recesses keep the room's age readable at character scale.
    ctx.strokeStyle = '#0c191f70';
    ctx.lineWidth = 2;
    for (let i = 0; i < 13; i++) {
      const x = (i * 167 + 38) % 1200,
        y = 190 + ((i * 61) % 350);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 9, y + 13);
      ctx.lineTo(x + 2, y + 25);
      ctx.stroke();
    }
  }
  assets.sandstone(ctx, door.x - 16, door.y - 18, door.w + 32, door.h + 18, true);
  const doorOpen =
    stage.room === 'exterior'
      ? stage.entranceOpen
      : stage.room === 'counterweight'
        ? stage.counterweight.done
        : stage.solar.done;
  ctx.fillStyle = '#131c20';
  ctx.fillRect(door.x, door.y, door.w, door.h);
  if (!doorOpen && stage.room !== 'chamber') assets.sandstone(ctx, door.x, door.y, door.w, door.h);
  if (stage.room === 'exterior') {
    stage.solids.slice(1).forEach((s) => assets.sandstone(ctx, s.x, s.y, s.w, s.h, true));
    ctx.fillStyle = '#182a30';
    ctx.fillRect(door.x, door.y, door.w, door.h);
    const lift = stage.entrance.progress * 145;
    ctx.save();
    ctx.beginPath();
    ctx.rect(door.x, door.y - 150, door.w, door.h + 150);
    ctx.clip();
    assets.sandstone(ctx, door.x, door.y - lift, door.w, door.h, true);
    ctx.restore();
    ctx.strokeStyle = '#e9c765';
    ctx.lineWidth = 5;
    for (const x of [1090, 1140]) {
      ctx.beginPath();
      ctx.moveTo(x, door.y - lift);
      ctx.lineTo(x, 310);
      ctx.lineTo(885, 310);
      ctx.lineTo(885, 540);
      ctx.stroke();
    }
    ctx.strokeStyle = stage.entrance.held ? '#ffe9a8' : '#a78948';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(885, 550, 27, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + stage.entrance.progress * 12;
      ctx.beginPath();
      ctx.moveTo(885, 550);
      ctx.lineTo(885 + Math.cos(a) * 25, 550 + Math.sin(a) * 25);
      ctx.stroke();
    }
    E.locks.forEach((s, i) => {
      assets.sandstone(ctx, s.x - 8, s.y - 8, 52, 53);
      ctx.strokeStyle = i < stage.entrance.released ? '#a7f2ce' : '#f6ce73';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(s.x + 18, s.y + 40);
      ctx.lineTo(s.x + (i < stage.entrance.released ? 35 : 3), s.y + 5);
      ctx.stroke();
      assets.glyph(ctx, s.x + 18, s.y - 24, i ? 'sun' : 'eye', ctx.strokeStyle);
    });
  }
  ctx.fillStyle = '#efdbac';
  ctx.textAlign = 'center';
  ctx.font = '700 22px monospace';
  ctx.fillText(TITLES[stage.room], stage.room === 'solar' ? 540 : 600, 86);
  ctx.font = '12px monospace';
  ctx.fillStyle = '#9dcac8';
  ctx.fillText(
    `${ELEVATION[stage.room]} M · ${stage.room === 'exterior' ? 'VOET VAN DE PIRAMIDE' : 'DE WEG NAAR DE TOP'}`,
    600,
    106,
  );
  if (stage.room === 'counterweight') {
    drawSaw(
      ctx,
      gallerySaw(
        stage.time,
        stage.counterweight.done || (stage.counterweight.remote && stage.counterweight.held),
      ),
      time,
    );
    const p = stage.counterweight;
    ctx.strokeStyle = '#a78b59';
    ctx.lineWidth = 4;
    for (const x of [440, 520]) {
      ctx.beginPath();
      ctx.moveTo(x, 170);
      ctx.lineTo(x, p.liftY);
      ctx.stroke();
    }
    ctx.strokeStyle = p.held && !p.remote ? '#ffd18c' : '#af8555';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(C.winch.x + 22, 550, 25, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + (p.held && !p.remote ? time : 0);
      ctx.beginPath();
      ctx.moveTo(312, 550);
      ctx.lineTo(312 + Math.cos(a) * 25, 550 + Math.sin(a) * 25);
      ctx.stroke();
    }
    assets.glyph(ctx, 312, 495, 'ankh', '#f2be7e', 25);
    ctx.fillStyle = '#95dbe2';
    ctx.font = '20px monospace';
    ctx.fillText('↑', 480, p.liftY - 16);

    ctx.fillStyle = p.done || (p.remote && p.held) ? '#88e9c2' : '#c6a262';
    ctx.fillRect(C.latch.x, 325, 40, 12);
    assets.glyph(ctx, 895, 305, 'ankh', p.charge ? '#baf4d0' : '#d6b97e');
    ctx.strokeStyle = '#4b9297';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(500, 350);
    ctx.lineTo(500, 175);
    ctx.lineTo(895, 175);
    ctx.lineTo(895, 310);
    ctx.stroke();
    ctx.fillStyle = '#e2d5a1';
    ctx.font = '13px monospace';
    ctx.fillText(p.remote ? 'BOVENBEDIENING ACTIEF' : 'LIFT · BEDIENING OVERDRAGEN', 755, 205);
    ctx.fillStyle = p.done ? '#8aebc4' : '#baa076';
    ctx.fillRect(870, 365, 50 * (p.done ? 1 : p.charge), 4);
  }
  if (stage.room === 'solar') {
    const p = stage.solar,
      traps = trapState(stage.time, p);
    S.stations.forEach((s, i) => {
      assets.sandstone(ctx, s.x, s.y + 25, s.w, 25, true);
      templeBand(ctx, s.x, s.y + 25, s.w);
      ctx.save();
      ctx.translate(s.x + 20, s.y + 15);
      ctx.rotate(i === p.matched ? (p.orientation * Math.PI) / 3 : 0);
      ctx.fillStyle = '#badcd7';
      ctx.fillRect(-18, -5, 36, 10);
      ctx.restore();
      assets.glyph(
        ctx,
        s.x + 20,
        s.y - 17,
        ['sun', 'wave', 'eye'][p.orientation],
        i === p.matched ? '#aaf4ee' : '#a48c54',
        20,
      );
    });
    S.targets.forEach((s, i) => {
      const color =
        i < p.matched
          ? '#83efca'
          : i === p.matched
            ? p.flareUntil > stage.time
              ? '#ff8b67'
              : '#fff0a5'
            : '#68746e';
      assets.sandstone(ctx, s.x - 8, s.y - 8, s.w + 16, s.h + 16);
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = i === p.matched ? 18 : 0;
      polygon(
        ctx,
        [
          [s.x + s.w / 2, s.y],
          [s.x + s.w, s.y + s.h / 2],
          [s.x + s.w / 2, s.y + s.h],
          [s.x, s.y + s.h / 2],
        ],
        color,
        '#f3d16f',
      );
      ctx.restore();
      assets.glyph(ctx, s.x + s.w / 2, s.y - 30, S.code[i], color, 22);
    });
    for (let i = p.matched; i < 3; i++) {
      const g = S.gates[i];
      templeBand(ctx, g.x, g.y, 20);
      assets.glyph(ctx, g.x + 10, g.y + 70, 'ankh', '#fff0ad');
    }
    if (p.focused) {
      const s = S.stations[p.matched],
        t = S.targets[p.matched];
      if (s && t) {
        ctx.strokeStyle = '#ffde7977';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(s.x + 20, s.y + 10);
        ctx.lineTo(t.x + t.w / 2, t.y + t.h / 2);
        ctx.stroke();
      }
    }
    drawSaw(ctx, traps.saw, time);
    if (traps.block) {
      const b = traps.block;
      assets.sandstone(ctx, b.x, b.y, b.w, b.h, true);
      assets.glyph(ctx, b.x + 19, b.y + 19, 'sun');
    }
    for (let x = 563; x < 1040; x += 24)
      polygon(
        ctx,
        [
          [x, 580],
          [x + 8, traps.spikes ? 554 : 576],
          [x + 16, 580],
        ],
        traps.spikes ? '#f0e2b0' : '#665b3c',
      );
    ctx.fillStyle = traps.warning
      ? '#ffa850'
      : p.focused || p.wardUntil > stage.time
        ? '#78eac9'
        : '#745d36';
    ctx.fillRect(555, 578, 480, 3);
    if (traps.stoneWarning) {
      ctx.fillStyle = '#ffdb83';
      for (let i = 0; i < 8; i++)
        ctx.fillRect(510 + i * 6, 205 + ((time * 80 + i * 19) % 370), 2, 4);
      ctx.fillRect(508, 577, 54, 3);
    }
    if (traps.stone) {
      const b = traps.stone;
      assets.sandstone(ctx, b.x, b.y, b.w, b.h, true);
    }
    ctx.fillStyle = '#f9d781';
    ctx.font = '12px monospace';
    ctx.fillText('VERANKER → RICHT → SCHIET → KLIM', 850, 605);
  }
  if (stage.room === 'solar' && stage.solar.done) {
    assets.glyph(ctx, 1012, 127, 'eye', stage.secret.reveal > 0 ? '#abf7df' : '#8c7c53', 14);
    ctx.strokeStyle = '#ab8d48';
    ctx.strokeRect(930, 92, 104, 68);
  }
  if (stage.room === 'chamber') drawChamber(ctx, stage, assets);
  if (stage.room === 'secret') {
    assets.glyph(
      ctx,
      372,
      500,
      ['sun', 'wave', 'eye'][stage.secret.orientation],
      stage.secret.held ? '#fff4aa' : '#bfa55b',
      32,
    );
    ctx.strokeStyle = '#e2ba59';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(372, 550, 25, 0, Math.PI * 2);
    ctx.stroke();
    G.targets.forEach((t, i) => {
      assets.glyph(
        ctx,
        t.x + 15,
        t.y - 30,
        ['wave', 'eye'][i],
        i < stage.secret.matched ? '#8ef3d0' : '#eadc9c',
        28,
      );
      polygon(
        ctx,
        [
          [t.x + 15, t.y],
          [t.x + 30, t.y + 15],
          [t.x + 15, t.y + 30],
          [t.x, t.y + 15],
        ],
        i < stage.secret.matched ? '#68d4bf' : '#7e9ca4',
        '#f2d16d',
      );
    });
    assets.sandstone(ctx, 1010, 394, 80, 6, true);
    templeBand(ctx, 1010, 395, 80);
    if (!stage.secret.done && !stage.session.gems.gold && stage.secret.matched === 2) {
      const y = 365 + Math.sin(time * 3) * 4;
      polygon(
        ctx,
        [
          [1045, y - 15],
          [1059, y],
          [1045, y + 18],
          [1031, y],
        ],
        '#f7ce64',
        '#fff0bc',
      );
    }
    assets.sandstone(ctx, G.exit.x - 8, G.exit.y - 8, G.exit.w + 16, G.exit.h + 8, true);
    ctx.fillStyle = '#14222a';
    ctx.fillRect(G.exit.x, G.exit.y, G.exit.w, G.exit.h);
    ctx.fillStyle = '#ddc598';
    ctx.font = '22px monospace';
    ctx.fillText('←', 52, 520);
  }
  if (stage.room !== 'exterior') {
    ctx.save();
    const shade = ctx.createRadialGradient(600, 380, 180, 600, 380, 700);
    shade.addColorStop(0, '#00000000');
    shade.addColorStop(1, '#030e18b0');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 110, 1200, 550);
    ctx.restore();
    ctx.fillStyle = '#f9d99b55';
    for (let i = 0; i < 24; i++)
      ctx.fillRect((i * 157 + time * 5) % 1200, 170 + ((i * 79 + time * 8) % 380), 1, 1);
  }
}

function drawChamber(ctx, stage, assets) {
  const c = stage.chamber;
  const t = stage.motion?.matches ? 0 : stage.time;
  ctx.save();
  const aura = ctx.createRadialGradient(570, 305, 15, 570, 305, 240);
  aura.addColorStop(0, c.unlockedAt !== null ? '#ffe6a885' : '#e6bb442e');
  aura.addColorStop(1, '#e6bb4400');
  ctx.fillStyle = aura;
  ctx.fillRect(320, 125, 500, 450);
  ctx.fillStyle = '#153e49';
  ctx.strokeStyle = '#e7c469';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(570, 292, 91, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.strokeStyle = '#d5b44d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(570 + Math.cos(a) * 100, 292 + Math.sin(a) * 100);
    ctx.lineTo(570 + Math.cos(a) * 121, 292 + Math.sin(a) * 121);
    ctx.stroke();
  }
  polygon(
    ctx,
    [
      [525, 236],
      [615, 236],
      [637, 327],
      [595, 357],
      [545, 357],
      [503, 327],
    ],
    '#e4c15f',
    '#fff1ac',
  );
  for (let i = 0; i < 7; i++) {
    ctx.strokeStyle = '#287a8b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(519 + i * 17, 240);
    ctx.lineTo(508 + i * 20, 328);
    ctx.stroke();
  }
  polygon(
    ctx,
    [
      [541, 258],
      [599, 258],
      [604, 310],
      [585, 332],
      [555, 332],
      [536, 310],
    ],
    '#eddba0',
  );
  ctx.fillStyle = '#164551';
  ctx.fillRect(544, 278, 17, 5);
  ctx.fillRect(579, 278, 17, 5);
  ctx.fillRect(561, 313, 20, 3);
  ctx.restore();
  assets.sandstone(ctx, 410, 395, 320, 185, true);
  templeBand(ctx, 410, 395, 320);
  templeBand(ctx, 410, 564, 320);
  ['blue', 'green', 'gold'].forEach((color, i) => {
    const x = 480 + i * 90,
      y = 455 - (c.unlockedAt === null ? Math.sin((Math.PI * c.charge) / 2) * 35 : 0),
      owned = stage.session.gems[color];
    const tint = ['#71dcff', '#7cf2aa', '#f9d074'][i];
    ctx.save();
    ctx.shadowColor = tint;
    ctx.shadowBlur = owned ? 20 : 0;
    polygon(
      ctx,
      [
        [x, y - 22],
        [x + 17, y],
        [x, y + 22],
        [x - 17, y],
      ],
      owned ? tint : '#263236',
      owned ? '#fff3d4' : '#82775b',
    );
    ctx.restore();
    if (c.charge > 0 || c.unlockedAt !== null) {
      ctx.strokeStyle = tint;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 475);
      ctx.lineTo(570, 350);
      ctx.stroke();
    }
    assets.glyph(ctx, x, 505, ['eye', 'wave', 'sun'][i], '#846a45');
  });
  CHAMBER.contacts.forEach((s, id) =>
    assets.glyph(ctx, s.x + 22, 550, id ? 'ankh' : 'eye', c.charge > 0 ? '#fff1ba' : '#cfa465', 30),
  );
  ctx.fillStyle = '#ffdc8a';
  ctx.fillRect(480, 535, (180 * c.charge) / 2, 4);
  for (const route of ['regular', 'alternate']) {
    const s = CHAMBER[route],
      open = route === 'regular' || c.unlockedAt !== null;
    assets.sandstone(ctx, s.x - 14, s.y - 20, s.w + 28, s.h + 20, true);
    ctx.fillStyle = '#111f26';
    ctx.fillRect(s.x, s.y, s.w, s.h);
    if (open) {
      const color = route === 'regular' ? '#65d9ff' : '#f9d17a';
      ctx.save();
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 25;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(s.x + s.w / 2, s.y + s.h / 2, 32, 59, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = color;
      ctx.fill();
      ctx.globalAlpha = 1;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + (stage.motion?.matches ? 0 : stage.time);
        ctx.fillRect(s.x + s.w / 2 + Math.cos(a) * 25, s.y + s.h / 2 + Math.sin(a) * 52, 2, 3);
      }
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = 0.22;
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.ellipse(
          s.x + s.w / 2,
          s.y + s.h / 2,
          24 - i * 5,
          50 - i * 7,
          t * 0.2 + i,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.fillStyle = open ? '#f2dfb6' : '#8c826d';
    ctx.font = '700 14px monospace';
    ctx.fillText(route === 'regular' ? 'LEVEL 2' : 'LEVEL 5', s.x + s.w / 2, 420);
  }
  if (c.unlockedAt !== null && stage.time - c.unlockedAt < 1.5) {
    ctx.fillStyle = `rgba(255,215,132,${Math.sin(((stage.time - c.unlockedAt) / 1.5) * Math.PI) * 0.35})`;
    ctx.fillRect(0, 0, 1200, 660);
  }
}
