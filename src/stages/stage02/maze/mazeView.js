import { drawAsset } from '../gate/gateAssets.js';
import { runeStone } from '../gate/gateView.js';
import { MAZE_EXIT, MAZE_MAP, MAZE_RUNES, ORIGIN_Y, TILE, cellRect } from './diamondMaze.js';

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
  // A glimmer peeking out of the dirt invites digging.
  if (maze.glimmers.has(r * MAZE_MAP[0].length + c)) {
    const tw = 0.5 + 0.5 * Math.sin(time * 3 + c * 1.7 + r);
    const gx = x + 10 + hash(c * 5 + r) * 20,
      gy = y + 10 + hash(r * 3 + c) * 20;
    ctx.fillStyle = `rgba(255, 226, 120, ${0.35 + tw * 0.6})`;
    ctx.fillRect(gx - 1, gy - 4, 2, 8);
    ctx.fillRect(gx - 4, gy - 1, 8, 2);
  }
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

// Daylight falling down the shaft that leads back up to the ancient bridge.
function drawExit(ctx, time, reduced) {
  const { x, w } = MAZE_EXIT;
  const bottom = MAZE_EXIT.y + MAZE_EXIT.h;
  ctx.save();
  const light = ctx.createLinearGradient(0, 0, 0, bottom);
  light.addColorStop(0, '#fff4c8cc');
  light.addColorStop(1, '#fff4c81a');
  ctx.fillStyle = light;
  ctx.fillRect(x + 2, 0, w - 4, bottom);
  const sway = reduced ? 0 : Math.sin(time * 1.6) * 3;
  ctx.strokeStyle = '#4f7a3a';
  ctx.lineWidth = 3;
  for (const [dx, len] of [
    [9, 110],
    [27, 80],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, 0);
    ctx.quadraticCurveTo(x + dx + sway, len / 2, x + dx - sway / 2, len);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff8dc';
  for (let i = 0; i < 6; i++) {
    const t = reduced ? i / 6 : (time * 0.3 + i / 6) % 1;
    ctx.globalAlpha = Math.sin(t * Math.PI) * 0.8;
    ctx.fillRect(x + 6 + ((i * 13) % (w - 12)), t * bottom, 2, 2);
  }
  ctx.restore();
}

export function drawMaze(ctx, maze, players, time, reduced, width) {
  MAZE_MAP.forEach((row, r) =>
    [...row].forEach((_, c) => {
      const kind = maze.tile(c, r);
      if (kind === 'dirt') dirtTile(ctx, c, r, maze, time);
      else if (kind) rockTile(ctx, maze, c, r, kind);
      else {
        // Open cave: the jungle backdrop, dimmed.
        ctx.fillStyle = '#0a1008b8';
        ctx.fillRect(c * TILE, ORIGIN_Y + r * TILE, TILE, TILE);
      }
    }),
  );
  ctx.fillStyle = 'hsl(75, 10%, 15%)';
  ctx.fillRect(0, 0, width, ORIGIN_Y);
  drawExit(ctx, time, reduced);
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

export function drawCarriedDiamond(ctx, maze, players, time) {
  const d = maze.diamond;
  if (d.carrier === null) return;
  const p = players[d.carrier];
  drawDiamond(ctx, p.x + p.w / 2, p.y - 14, time, 9);
}

// Reward feedback: glimmer bursts with a floating +1, the big diamond find, beetle pops.
export function drawMazeRewards(ctx, maze, time, reduced) {
  for (const effect of maze.effects) {
    const age = time - effect.at;
    ctx.save();
    if (effect.kind === 'glimmer' && age < 0.9) {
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
  const label = `✦ ${maze.glimmersFound}/${maze.glimmersTotal}`;
  ctx.font = '800 14px ui-monospace, monospace';
  const w = ctx.measureText(label).width + 20;
  ctx.fillStyle = 'rgba(14, 22, 20, 0.8)';
  ctx.beginPath();
  ctx.roundRect(width - w - 16, 14, w, 26, 8);
  ctx.fill();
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
