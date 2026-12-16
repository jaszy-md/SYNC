import { drawAnubisPhoto } from './anubisPhoto.js';
// Replace these drawing functions through Stage3's assets option without changing puzzle state.
const paths = new Map();
function path(ctx, d, fill, stroke = '#4b301a', width = 1.5) {
  let p = paths.get(d);
  if (!p) {
    p = new Path2D(d);
    paths.set(d, p);
  }
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(p);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke(p);
  }
  return p;
}
function gradient(ctx, a, b, c = '#bd8830') {
  const g = ctx.createLinearGradient(10, 8, 90, 94);
  g.addColorStop(0, a);
  g.addColorStop(0.45, b);
  g.addColorStop(1, c);
  return g;
}
const gold = (ctx) => gradient(ctx, '#fff0aa', '#dca638', '#73501d');
function line(ctx, d, color, width = 1.4) {
  path(ctx, d, null, color, width);
}
function ellipse(ctx, x, y, rx, ry, fill, stroke) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}
function feather(ctx) {
  const d = 'M25 94 Q27 68 39 40 Q53 13 83 7 Q88 38 63 59 Q46 73 25 94Z';
  const p = path(ctx, d, gradient(ctx, '#fff9e2', '#ead8ad', '#a38554'), '#8f774b', 1.2);
  ctx.save();
  ctx.clip(p);
  for (let i = 0; i < 15; i++) {
    const y = 19 + i * 4.8;
    line(
      ctx,
      `M${81 - i * 3.2} ${y} Q${64 - i * 2.7} ${y + 5} ${28 + i * 0.1} ${y + 13}`,
      '#9b835340',
      0.9,
    );
  }
  ctx.restore();
  line(ctx, 'M20 98 Q39 58 79 11', '#f8e9be', 2.4);
  line(ctx, 'M23 95 Q42 57 79 11', '#ae8d4a', 0.8);
}
function stone(ctx, large) {
  const d = large
    ? 'M12 69L18 29 45 12 78 21 91 48 81 83 43 90 18 82Z'
    : 'M17 70L25 29 50 15 77 30 88 64 69 85 34 87Z';
  const p = path(ctx, d, gradient(ctx, '#d1c5a5', '#938b76', '#514e45'), '#5b5140', 2);
  path(ctx, 'M25 29L50 15 77 30 58 43 41 36Z', '#c6bda5', '#9d927c', 0.7);
  path(ctx, 'M17 70L25 29 41 36 34 63 34 87Z', '#69675b', null);
  path(ctx, 'M58 43L77 30 88 64 69 85 61 63Z', '#a99d82', null);
  ctx.save();
  ctx.clip(p);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = i % 3 ? '#ece2c42b' : '#302b2944';
    ctx.fillRect(12 + ((i * 29) % 80), 12 + ((i * 37) % 77), 1.3, 1.1);
  }
  ctx.restore();
  line(ctx, 'M34 63L49 55 58 43M49 55L61 63 69 85M25 29L31 43', '#4f4d43', 1.3);
}
function jar(ctx) {
  path(ctx, 'M24 28Q5 20 9 45Q10 59 23 58M76 28Q95 20 91 45Q90 59 77 58', null, '#624025', 7);
  path(ctx, 'M24 28Q5 20 9 45Q10 59 23 58M76 28Q95 20 91 45Q90 59 77 58', null, '#c9944c', 3);
  const body = path(
    ctx,
    'M32 20Q35 31 25 40Q9 55 18 77Q22 91 50 92Q78 91 82 77Q91 55 75 40Q65 31 68 20Z',
    gradient(ctx, '#efc37a', '#bb7839', '#673c24'),
    '#59361f',
    2,
  );
  ctx.save();
  ctx.clip(body);
  for (const y of [41, 65, 81]) {
    ctx.fillStyle = '#e7b961';
    ctx.fillRect(9, y, 82, 9);
    line(ctx, `M10 ${y}H90M10 ${y + 9}H90`, '#4e3930', 1.5);
  }
  for (let x = 14; x < 90; x += 12) line(ctx, `M${x} 65L${x + 6} 73 ${x + 12} 65`, '#304d4b', 2.5);
  for (let x = 22; x < 85; x += 16) path(ctx, `M${x} 46l5 -3 5 3 -5 3Z`, '#365c59', null);
  ctx.restore();
  ellipse(ctx, 50, 20, 20, 6, '#e1ad5f', '#6c4024');
  ellipse(ctx, 50, 19, 15, 3.8, '#382923');
  line(ctx, 'M26 50Q18 66 27 79', '#ffe0a36e', 4);
}
function ankh(ctx) {
  path(
    ctx,
    'M44 48C12 37 29 4 50 5C73 4 87 38 56 48L56 52H79V64H56V94H44V64H21V52H44ZM49 37C63 33 67 15 50 15C34 15 37 33 49 37Z',
    gold(ctx),
    '#785224',
    2,
  );
  line(ctx, 'M25 55H47V91M55 55H75M44 43C24 34 34 10 50 9', '#ffe6a3', 1.7);
}
function scarab(ctx) {
  for (const y of [37, 53, 69])
    line(ctx, `M32 ${y}L15 ${y - 8} 8 ${y + 1}M68 ${y}L85 ${y - 8} 92 ${y + 1}`, '#c1933e', 4);
  path(ctx, 'M50 12Q18 4 13 30L23 80Q50 107 77 80L87 30Q82 4 50 12Z', gold(ctx), '#624621', 2);
  path(
    ctx,
    'M48 30Q20 14 24 61Q25 84 48 89ZM52 30Q80 14 76 61Q75 84 52 89Z',
    gradient(ctx, '#b3f1df', '#2f969b', '#153f56'),
    '#254e55',
    1.5,
  );
  for (const y of [46, 61, 75])
    line(ctx, `M26 ${y}Q38 ${y - 4} 48 ${y + 3}M74 ${y}Q62 ${y - 4} 52 ${y + 3}`, '#c1ba6b', 1.3);
  ellipse(ctx, 50, 22, 12, 10, '#255e6c', '#e5b14c');
  ellipse(ctx, 47, 19, 4, 3, '#c0f1df');
  line(ctx, 'M43 13L38 4M57 13L62 4', '#d4aa4a', 2);
}
function bar(ctx) {
  path(ctx, 'M15 42L62 22 89 39 41 62Z', '#f4ce69', '#986728', 1.7);
  path(ctx, 'M15 42L41 62V87L15 69Z', '#9d6c29', '#68481c', 1.7);
  path(ctx, 'M41 62L89 39V66L41 87Z', gold(ctx), '#7a531e', 1.7);
  line(ctx, 'M44 65L85 47M21 45L61 27', '#ffe7a0', 2);
  ctx.save();
  ctx.translate(38, 23);
  ctx.rotate(-0.43);
  ctx.scale(0.28, 0.28);
  ankh(ctx);
  ctx.restore();
  line(ctx, 'M56 70l12 -5M75 66l8 -4M22 58v7', '#ba8c36', 1.2);
}
function eye(ctx) {
  path(ctx, 'M22 46Q50 27 78 46Q50 68 22 46Z', '#d4b36e', '#574326', 2.5);
  ellipse(ctx, 50, 47, 8, 10, '#1b4755', '#524126');
  ellipse(ctx, 50, 47, 3, 7, '#10232b');
  line(ctx, 'M22 38Q48 20 78 36M49 59L45 77 34 73M58 58Q67 70 77 68', '#594426', 3);
}
function amulet(ctx) {
  ellipse(ctx, 50, 51, 39, 39, gold(ctx), '#75501d');
  ellipse(ctx, 50, 51, 33, 33, '#ce9e48', '#fce0a0');
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    line(
      ctx,
      `M${50 + Math.cos(a) * 34} ${51 + Math.sin(a) * 34}L${50 + Math.cos(a) * 37} ${51 + Math.sin(a) * 37}`,
      '#76552d',
      1.2,
    );
  }
  eye(ctx);
  path(ctx, 'M43 13V6Q50 -1 57 6V13', '#d5aa4a', '#75501d', 2);
  ellipse(ctx, 50, 7, 3, 3, '#3b3c2d');
}
function coins(ctx) {
  for (let i = 0; i < 3; i++) {
    const y = 78 - i * 10;
    path(ctx, `M17 ${y - 5}H76V${y + 4}Q47 ${y + 16} 17 ${y + 4}Z`, gold(ctx), '#765020', 1.5);
    ellipse(ctx, 47, y - 5, 30, 9, '#ebc068', '#765020');
  }
  ctx.save();
  ctx.translate(18, -3);
  ctx.scale(0.74, 0.74);
  ellipse(ctx, 59, 48, 29, 33, gold(ctx), '#755020');
  ellipse(ctx, 59, 48, 24, 28, '#d9aa4d', '#f6d78e');
  path(ctx, 'M63 27Q44 21 43 39L39 49H48L48 62H67L66 48Q76 40 63 27Z', '#ac813d', '#6d5228', 1.4);
  line(ctx, 'M47 36l13 -2M49 68H70M38 20l5 4M80 44l-4 2', '#f8dfa0', 1.5);
  ctx.restore();
}
function coffin(ctx) {
  path(ctx, 'M27 86L19 34Q18 8 49 6Q80 8 80 34L73 86 65 96H36Z', gold(ctx), '#674921', 2);
  path(ctx, 'M73 87L80 34Q80 14 64 10Q91 15 88 38L80 88 65 96Z', '#85612d', '#5f4827', 1.5);
  path(ctx, 'M31 34Q25 10 49 10Q73 10 68 34L61 43H39Z', '#244a62', '#f4d57e', 1.5);
  for (let y = 16; y < 38; y += 6) line(ctx, `M29 ${y}H70`, '#e4be54', 2);
  path(ctx, 'M40 22Q50 15 60 22L58 35 50 43 42 35Z', '#e7c675', '#b38b40', 1);
  line(ctx, 'M42 27h5M53 27h5M50 29v5M46 36h8', '#634729', 1.2);
  path(ctx, 'M46 38L50 48 54 38', '#244c65', '#d1ac4e');
  for (let y = 52; y < 88; y += 9)
    line(ctx, `M31 ${y}L50 ${y + 8} 69 ${y}M35 ${y}H64`, '#86632c', 1.3);
  ellipse(ctx, 50, 58, 5, 6, '#3c9b9b', '#f4d37e');
}
export function drawAnubis(ctx, x, y, width = 100, height = 150, glow = 0) {
  ctx.save();
  ctx.translate(x - width / 2, y - height);
  ctx.scale(width / 100, height / 150);
  const black = gradient(ctx, '#5e6060', '#202b30', '#10181d');
  path(ctx, 'M9 145L12 107Q16 88 39 85H65Q87 93 91 112L94 145Z', black, '#10181b', 2);
  path(ctx, 'M30 90L19 58 24 31 61 26 78 67 73 95Z', '#1b4058', '#c7a44d', 2);
  for (let i = 0; i < 7; i++) line(ctx, `M${22 + i * 6} 35L${18 + i * 8} 88`, '#ceaa45', 3);
  path(
    ctx,
    'M34 66L27 43 22 5 35 24 44 39 51 24 57 2 65 42 79 46 98 57 95 65 75 70 65 88 42 91Z',
    black,
    '#b7954c',
    1.6,
  );
  path(ctx, 'M27 17L32 44 38 45Z', '#b88e3e', '#69532f', 1);
  path(ctx, 'M57 13L53 42 60 42Z', '#bd9947', '#69532f', 1);
  path(ctx, 'M59 49Q69 43 77 49L69 54Z', glow ? '#fff5b4' : '#cfa743', '#6e542b', 1);
  if (glow) {
    ctx.save();
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#ffe297';
    ellipse(ctx, 69, 49, 4, 2, '#fff0b0');
    ctx.restore();
  }
  ellipse(ctx, 69, 49, 1.2, 2.4, '#1b2629');
  path(ctx, 'M91 56L99 58 96 63 91 61Z', '#111c22', null);
  line(ctx, 'M76 65Q86 68 94 63M49 59Q57 69 56 79', '#9d8b63', 1.2);
  path(ctx, 'M22 96Q49 119 80 96L85 110Q50 141 17 111Z', '#1c4860', '#e8c86b', 2.4);
  for (let i = 0; i < 9; i++)
    line(
      ctx,
      `M${24 + i * 6} ${101 + Math.sin((i / 8) * Math.PI) * 9}L${23 + i * 7} ${115 + Math.sin((i / 8) * Math.PI) * 13}`,
      i % 2 ? '#e7c269' : '#4a9da0',
      3.6,
    );
  ellipse(ctx, 51, 114, 7, 8, gold(ctx), '#584629');
  ellipse(ctx, 50, 113, 3, 4, '#4cabab');
  path(ctx, 'M8 143H95V150H8Z', gold(ctx), '#5f4829', 2);
  ctx.restore();
}
export function drawScaleItem(ctx, kind, x, y, size = 68, glow = false) {
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 100, size / 100);
  ellipse(ctx, 50, 91, 31, 5, '#080e123d');
  if (glow) {
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#f9d775';
  }
  if (kind === 'feather') feather(ctx);
  else if (kind === 'feathers') {
    ctx.save();
    ctx.translate(-5, 9);
    ctx.scale(0.83, 0.83);
    feather(ctx);
    ctx.restore();
    ctx.translate(17, 0);
    ctx.scale(0.83, 0.83);
    feather(ctx);
  } else if (kind === 'riverstone') {
    ctx.translate(4, 17);
    ctx.scale(0.94, 0.65);
    stone(ctx, false);
  } else if (kind === 'heavyBoulder') {
    ctx.translate(-7, -3);
    ctx.scale(1.14, 1.04);
    stone(ctx, true);
  } else if (kind === 'stone' || kind === 'boulder') stone(ctx, kind === 'boulder');
  else if (kind === 'jar' || kind === 'filledJar') {
    jar(ctx);
    if (kind === 'filledJar') ellipse(ctx, 50, 19, 15, 3.8, '#d6bb84', '#725a32');
  } else if (kind === 'ankh') ankh(ctx);
  else if (kind === 'scarab') scarab(ctx);
  else if (kind === 'gold' || kind === 'wideGold') {
    if (kind === 'wideGold') {
      ctx.translate(-9, 0);
      ctx.scale(1.18, 1);
    }
    bar(ctx);
  } else if (kind === 'copperCoins') {
    for (let i = 0; i < 3; i++) {
      const y = 76 - i * 12;
      path(ctx, `M20 ${y - 4}H79V${y + 3}Q50 ${y + 17} 20 ${y + 3}Z`, '#9b5938', '#573828', 2);
      ellipse(ctx, 50, y - 4, 30, 9, '#c78d59', '#efd0a0');
    }
  } else if (kind === 'coins') coins(ctx);
  else if (kind === 'amulet') amulet(ctx);
  else if (kind === 'coffin') coffin(ctx);
  else if (kind === 'anubis') {
    path(ctx, 'M8 89H93V97H8Z', gold(ctx), '#5e492c', 2);
    drawAnubis(ctx, 50, 90, 70, 83);
  }
  ctx.restore();
}
export const anubisAssets = { scaleItem: drawScaleItem, anubis: drawAnubisPhoto };
