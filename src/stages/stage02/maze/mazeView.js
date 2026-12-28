import { drawAsset } from '../../../shared/gate/gateAssets.js';
import { drawPortal, runeStone } from '../../../shared/gate/gateView.js';
import {
  MAZE_EXIT,
  MAZE_MAP,
  MAZE_RUNES,
  ORIGIN_Y,
  SAND_STEP,
  TILE,
  cellRect,
} from './diamondMaze.js';

// Rendering only; the maze grid and objects come from DiamondMaze.
const hash = (n) => {
  const s = Math.sin(n * 91.7) * 43758.5453;
  return s - Math.floor(s);
};

function rockTile(ctx, maze, c, r, kind) {
  const { x, y, w, h } = cellRect(c, r);
  const shade = 17 + hash(c * 31 + r * 7) * 4;
  ctx.fillStyle = `hsl(75, 10%, ${shade}%)`;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#ffffff0a';
  for (let i = 0; i < 3; i++)
    ctx.fillRect(x + hash(c * 7 + r + i) * 30, y + hash(r * 11 + c + i) * 30, 8, 5);
  // Edge shading where rock meets the open cave.
  if (!maze.tile(c, r + 1) && r < MAZE_MAP.length - 1) {
    ctx.fillStyle = '#00000055';
    ctx.fillRect(x, y + h - 6, w, 6);
  }
  // Mossy lip on surfaces players walk on.
  if (!maze.tile(c, r - 1) && r > 0) {
    ctx.fillStyle = '#4f6b2c';
    ctx.fillRect(x, y, w, 5);
    ctx.fillStyle = '#6f8c3a';
    for (let i = 0; i < 4; i++) ctx.fillRect(x + hash(c + i * 3 + r) * 36, y + 4, 3, 3);
  }
  if (kind === 'narrow' || kind === 'low') {
    const ext = kind === 'narrow' ? 16 : 22;
    ctx.fillStyle = '#3d3a31';
    ctx.fillRect(x, y + h, w, ext);
    ctx.fillStyle = '#4f6b2c';
    for (let i = 0; i < 3; i++) ctx.fillRect(x + 6 + i * 12, y + h + ext - 2, 3, 6);
  }
}

function dirtTile(ctx, c, r, maze, time) {
  const { x, y, w, h } = cellRect(c, r);
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#7d5a35';
  for (let i = 0; i < 6; i++)
    ctx.fillRect(x + hash(c * 13 + i) * 34, y + hash(r * 17 + i) * 34, 5, 4);
  ctx.strokeStyle = '#3a5a22';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 8, y);
  ctx.quadraticCurveTo(x + 14, y + 16, x + 9, y + 30);
  ctx.stroke();
  // The edge of a buried coin peeks out of the dirt and invites digging.
  if (maze.buriedCoins.has(r * MAZE_MAP[0].length + c)) {
    const gx = x + 10 + hash(c * 5 + r) * 16,
      gy = y + 12 + hash(r * 3 + c) * 14;
    const tw = 0.6 + 0.4 * Math.sin(time * 3 + c * 1.7 + r);
    ctx.fillStyle = '#7a5410';
    ctx.fillRect(gx - 1, gy - 1, 14, 6);
    ctx.fillStyle = `rgba(255, 205, 70, ${tw})`;
    ctx.fillRect(gx, gy, 12, 4);
    ctx.fillStyle = '#fff2b0';
    ctx.fillRect(gx + 2, gy, 3, 1);
  }
}

function sandTile(ctx, c, r, dx = 0, dy = 0) {
  const { w, h } = cellRect(c, r);
  const x = c * TILE + dx,
    y = ORIGIN_Y + r * TILE + dy;
  ctx.fillStyle = '#c9a25e';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#e0bd78';
  for (let i = 0; i < 10; i++)
    ctx.fillRect(x + hash(c * 19 + r * 3 + i) * 37, y + hash(r * 23 + c + i * 7) * 37, 3, 2);
  ctx.fillStyle = '#a8833f';
  for (let i = 0; i < 6; i++)
    ctx.fillRect(x + hash(c * 7 + r * 13 + i * 5) * 37, y + hash(r * 5 + c * 3 + i) * 37, 2, 2);
}

function boulder(ctx, b, time, reduced) {
  const wobble = b.state === 'wobble' && !reduced ? Math.sin(time * 50) * 2 : 0;
  const cx = b.x + TILE / 2 + wobble,
    cy = b.y + TILE / 2;
  drawAsset(ctx, 'boulder', { x: b.x + wobble, y: b.y, w: TILE, h: TILE }, () => {
    ctx.save();
    const g = ctx.createRadialGradient(cx - 6, cy - 7, 3, cx, cy, 20);
    g.addColorStop(0, '#9b9584');
    g.addColorStop(1, '#4a463b');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#1f1c16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy + 1, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4f6b2c';
    ctx.fillRect(cx - 10, cy - 18, 12, 4);
    ctx.strokeStyle = '#2a271f';
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy - 4);
    ctx.lineTo(cx + 5, cy + 4);
    ctx.stroke();
    ctx.restore();
  });
}

export function drawDiamond(ctx, cx, cy, time, size = 13) {
  drawAsset(ctx, 'diamond', { x: cx - size, y: cy - size, w: size * 2, h: size * 2 }, () => {
    ctx.save();
    ctx.shadowColor = '#7dffb0';
    ctx.shadowBlur = 12 + Math.sin(time * 4) * 4;
    ctx.fillStyle = '#3ee58a';
    ctx.strokeStyle = '#0f5a32';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - size);
    ctx.lineTo(cx + size * 0.8, cy - size * 0.2);
    ctx.lineTo(cx, cy + size);
    ctx.lineTo(cx - size * 0.8, cy - size * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c9ffe0';
    ctx.fillRect(cx - 3, cy - size * 0.55, 4, 4);
    ctx.restore();
  });
}

// The exit in the floor: glowing portal water, closed by an iron grate with a
// lock until the key is used. Players fall through and disappear out of the bottom.
function drawExit(ctx, maze, time, reduced) {
  const { x, y, w, h } = MAZE_EXIT;
  // Glowing blue portal water under the grate: the way out, same look as the gate portal.
  drawPortal(ctx, { x, y: y + 6, w, h: h - 6 }, time, reduced);
  ctx.save();
  const pulse = reduced ? 0.5 : 0.4 + 0.2 * Math.sin(time * 2.2);
  const glow = ctx.createRadialGradient(x + w / 2, y + 6, 4, x + w / 2, y + 6, w);
  glow.addColorStop(0, `rgba(127, 230, 255, ${pulse})`);
  glow.addColorStop(1, 'rgba(127, 230, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - w / 2, y - w, w * 2, w + 6);
  if (!maze.locked) {
    // The grate swings down into the drop after unlocking.
    const k = Math.min(1, (time - maze.unlockedAt) / 0.5);
    ctx.globalAlpha = 1 - k;
  }
  if (maze.locked || time - maze.unlockedAt < 0.5) {
    ctx.fillStyle = '#3b3a36';
    ctx.fillRect(x, y, w, 8);
    ctx.strokeStyle = '#6d6a60';
    ctx.lineWidth = 3;
    for (let bx = x + 6; bx < x + w; bx += 10) {
      ctx.beginPath();
      ctx.moveTo(bx, y + 2);
      ctx.lineTo(bx, y + 8);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4c4a44';
    ctx.strokeRect(x + 1, y + 1, w - 2, 7);
    // Padlock in the middle of the grate.
    const lx = x + w / 2,
      ly = y - 6 + (reduced ? 0 : Math.sin(time * 2) * 1);
    ctx.strokeStyle = '#c9a23a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(lx, ly - 4, 6, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#e8c04a';
    ctx.fillRect(lx - 8, ly - 4, 16, 13);
    ctx.fillStyle = '#5a4210';
    ctx.fillRect(lx - 1.5, ly, 3, 6);
  }
  ctx.restore();
}

function drawKey(ctx, x, y) {
  ctx.save();
  ctx.strokeStyle = '#ffe58b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x + 9, y + 10, 7, 0, Math.PI * 2);
  ctx.moveTo(x + 16, y + 10);
  ctx.lineTo(x + 30, y + 10);
  ctx.lineTo(x + 30, y + 19);
  ctx.moveTo(x + 24, y + 10);
  ctx.lineTo(x + 24, y + 16);
  ctx.stroke();
  ctx.restore();
}

export function drawCoin(ctx, cx, cy, time, size = 9) {
  const spin = Math.abs(Math.cos(time * 3 + cx * 0.05));
  const w = Math.max(2, size * spin);
  ctx.save();
  ctx.fillStyle = '#8a5e10';
  ctx.fillRect(cx - w - 1, cy - size - 1, w * 2 + 2, size * 2 + 2);
  ctx.fillStyle = '#f2c23c';
  ctx.fillRect(cx - w, cy - size, w * 2, size * 2);
  ctx.fillStyle = '#ffe58b';
  ctx.fillRect(cx - w + 1, cy - size + 2, Math.max(1, w * 0.6), size * 2 - 4);
  if (spin > 0.5) {
    ctx.fillStyle = '#b8861c';
    ctx.fillRect(cx - 1, cy - size + 4, 2, size * 2 - 8);
  }
  ctx.restore();
}

// Dirt holding up sand is cracked and lets a thin trickle through, so the open cave below reads
// as where the sand wants to go.
function drawSandHints(ctx, maze, time, reduced) {
  const cols = MAZE_MAP[0].length;
  maze.tiles.forEach((kind, i) => {
    if (kind !== 'dirt' || maze.tiles[i - cols] !== 'sand') return;
    const c = i % cols,
      r = Math.floor(i / cols);
    const { x, y } = cellRect(c, r);
    ctx.save();
    ctx.strokeStyle = '#2b1b0c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 4);
    ctx.lineTo(x + 16, y + 18);
    ctx.lineTo(x + 12, y + 28);
    ctx.lineTo(x + 22, y + 38);
    ctx.moveTo(x + 30, y + 6);
    ctx.lineTo(x + 25, y + 20);
    ctx.stroke();
    if (!maze.tile(c, r + 1)) {
      ctx.fillStyle = '#e0bd78';
      for (let g = 0; g < 5; g++) {
        const t = reduced ? g / 5 : (time * 0.9 + g / 5) % 1;
        ctx.globalAlpha = 0.9 * (1 - t);
        ctx.fillRect(x + 20 + Math.sin(g * 2.3) * 2, y + TILE + t * 70, 2, 3);
      }
    }
    ctx.restore();
  });
}

export function drawMaze(ctx, maze, players, time, reduced, width) {
  MAZE_MAP.forEach((row, r) =>
    [...row].forEach((_, c) => {
      const kind = maze.tile(c, r);
      if (kind === 'dirt') dirtTile(ctx, c, r, maze, time);
      else if (kind === 'sand') return;
      else if (kind === 'grate') return;
      else if (kind) rockTile(ctx, maze, c, r, kind);
      else {
        // Open cave: the jungle backdrop, dimmed.
        ctx.fillStyle = '#0a1008b8';
        ctx.fillRect(c * TILE, ORIGIN_Y + r * TILE, TILE, TILE);
      }
    }),
  );
  MAZE_MAP.forEach((row, r) =>
    [...row].forEach((_, c) => {
      if (maze.tile(c, r) !== 'sand') return;
      const anim = maze.sandAnim.get(r * row.length + c);
      const k = anim && !reduced ? Math.min(1, (time - anim.at) / SAND_STEP) : 1;
      sandTile(ctx, c, r, anim ? anim.dc * TILE * (1 - k) : 0, -TILE * (1 - k));
    }),
  );
  drawSandHints(ctx, maze, time, reduced);
  ctx.fillStyle = 'hsl(75, 10%, 15%)';
  ctx.fillRect(0, 0, width, ORIGIN_Y);
  drawExit(ctx, maze, time, reduced);
  for (const coin of maze.coins)
    if (!coin.taken) drawCoin(ctx, coin.x + TILE / 2, coin.y + TILE - 14, time);
  if (maze.key.carrier === null && !maze.key.used && !maze.key.hidden)
    drawKey(ctx, maze.key.x + 5, maze.key.y + 14);
  const agile = players[0];
  MAZE_RUNES.forEach((rune, i) => {
    const near = agile && Math.abs(agile.x + agile.w / 2 - (rune.x + rune.w / 2)) < 80;
    drawAsset(ctx, 'shrinkRune', rune, () =>
      runeStone(ctx, rune, 'agility', near && maze.size.phase === 'normal' ? 0.9 : 0.35, 61 + i),
    );
  });
  maze.boulders.forEach((b) => boulder(ctx, b, time, reduced));
  maze.enemies.forEach((enemy) => beetle(ctx, enemy, time, reduced));
  const d = maze.diamond;
  if (d.carrier === null) drawDiamond(ctx, d.x + TILE / 2, d.y + TILE / 2, time);
  for (const effect of maze.effects)
    if (effect.kind === 'dust') {
      const t = (time - effect.at) / 0.6;
      if (t > 1) continue;
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = '#8a6a44';
      for (let i = 0; i < 8; i++)
        ctx.fillRect(effect.x + hash(i) * TILE, effect.y + hash(i + 4) * TILE - t * 12, 4, 4);
      ctx.restore();
    }
}

function beetle(ctx, enemy, time, reduced) {
  if (!enemy.alive) return;
  drawAsset(ctx, 'beetle', enemy, () => {
    const { x, y, w, h, dir } = enemy;
    const step = reduced ? 0 : Math.sin(time * 14 + x * 0.1) * 2;
    ctx.save();
    ctx.strokeStyle = '#1a1f10';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const lx = x + 7 + i * 8;
      ctx.beginPath();
      ctx.moveTo(lx, y + h - 6);
      ctx.lineTo(lx + (i % 2 ? step : -step), y + h);
      ctx.stroke();
    }
    const shell = ctx.createLinearGradient(x, y, x, y + h);
    shell.addColorStop(0, '#5e7d2a');
    shell.addColorStop(1, '#24330f');
    ctx.fillStyle = shell;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + h - 5);
    ctx.quadraticCurveTo(x + w / 2, y - 6, x + w - 2, y + h - 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 2);
    ctx.lineTo(x + w / 2, y + h - 6);
    ctx.stroke();
    const head = dir > 0 ? x + w - 3 : x + 3;
    ctx.fillStyle = '#1a1f10';
    ctx.fillRect(head - 4, y + h - 13, 8, 8);
    ctx.fillStyle = '#ff5a3c';
    ctx.fillRect(head + (dir > 0 ? 1 : -3), y + h - 11, 2, 2);
    ctx.restore();
  });
}

export function drawGameOver(ctx, width, height) {
  ctx.save();
  ctx.fillStyle = '#05080499';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6a4a';
  ctx.font = '900 54px ui-monospace, monospace';
  ctx.fillText('GAME OVER', width / 2, height / 2);
  ctx.fillStyle = '#eff4e6';
  ctx.font = '700 15px ui-monospace, monospace';
  ctx.fillText('Jullie zitten vast. Terug naar de oude brug...', width / 2, height / 2 + 34);
  ctx.restore();
}

// What a player carries floats above their head and moves with them: it is drawn
// together with the player, so it fades and disappears through the portal with them.
export function drawCarriedItems(ctx, maze, player, time) {
  if (maze.key.carrier === player.id)
    drawKey(ctx, player.x + player.w / 2 - 16, player.y - 44 + Math.sin(time * 3) * 2);
  if (maze.diamond.carrier === player.id)
    drawDiamond(ctx, player.x + player.w / 2, player.y - 14, time, 9);
}

// Reward feedback: glimmer bursts with a floating +1, the big diamond find, beetle pops.
export function drawMazeRewards(ctx, maze, time, reduced) {
  for (const effect of maze.effects) {
    const age = time - effect.at;
    ctx.save();
    if (effect.kind === 'coin' && age < 0.9) {
      const t = age / 0.9;
      const cx = effect.x + TILE / 2,
        cy = effect.y + TILE / 2;
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = '#ffe27a';
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const d = 6 + t * 30;
        ctx.fillRect(cx + Math.cos(a) * d - 2, cy + Math.sin(a) * d - 2, 4, 4);
      }
      ctx.font = '900 16px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff4c8';
      ctx.strokeStyle = '#3a2a10';
      ctx.lineWidth = 3;
      ctx.strokeText('+1', cx, cy - 10 - t * 26);
      ctx.fillText('+1', cx, cy - 10 - t * 26);
    }
    if (effect.kind === 'treasure' && age < 1.2) {
      const t = age / 1.2;
      const cx = effect.x + TILE / 2,
        cy = effect.y + TILE / 2;
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = '#7dffb0';
      ctx.lineWidth = 4 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 10 + t * 90, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#c8ffe0';
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + (reduced ? 0 : t);
        const d = 14 + t * 70;
        ctx.fillRect(cx + Math.cos(a) * d - 2, cy + Math.sin(a) * d - 2, 5, 5);
      }
      if (age < 0.15) {
        ctx.globalAlpha = 0.35 * (1 - age / 0.15);
        ctx.fillStyle = '#d8ffe8';
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      }
    }
    if (effect.kind === 'grains' && age < 0.35) {
      const t = age / 0.35;
      ctx.globalAlpha = 0.8 * (1 - t);
      ctx.fillStyle = '#e8c88a';
      for (let i = 0; i < 4; i++)
        ctx.fillRect(effect.x + 6 + i * 9, effect.y - 6 + t * 18 + (i % 2) * 6, 2, 3);
    }
    if (effect.kind === 'pop' && age < 0.5) {
      const t = age / 0.5;
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = '#b6d86a';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.fillRect(
          effect.x + 15 + Math.cos(a) * t * 24,
          effect.y + 10 + Math.sin(a) * t * 24,
          4,
          4,
        );
      }
    }
    ctx.restore();
  }
}

// Glimmer counter, plus the progress of the hold-to-leave safety net.
export function drawMazeHud(ctx, maze, width, giveUpTime) {
  ctx.save();
  const label = `${maze.coinsFound}/${maze.coinsTotal}`;
  ctx.font = '800 14px ui-monospace, monospace';
  const w = ctx.measureText(label).width + 40;
  ctx.fillStyle = 'rgba(14, 22, 20, 0.8)';
  ctx.beginPath();
  ctx.roundRect(width - w - 16, 14, w, 26, 8);
  ctx.fill();
  drawCoin(ctx, width - w - 2, 27, 0, 7);
  ctx.fillStyle = '#ffe27a';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, width - 26, 27);
  if (maze.giveUp > 0.3) {
    const k = Math.min(1, maze.giveUp / giveUpTime);
    ctx.fillStyle = 'rgba(14, 22, 20, 0.85)';
    ctx.fillRect(width / 2 - 130, 16, 260, 30);
    ctx.fillStyle = '#fff4c8';
    ctx.fillRect(width / 2 - 124, 38, 248 * k, 4);
    ctx.textAlign = 'center';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('Terug naar de oude brug...', width / 2, 27);
  }
  ctx.restore();
}
