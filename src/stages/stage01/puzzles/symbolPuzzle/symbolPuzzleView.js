import { stage01Config } from '../../stage01Config.js';
import { machine } from '../../facilityView.js';
import { near } from '../../../../core/physics/collision.js';
import { symbolPuzzleConfig } from './symbolPuzzleConfig.js';
import { stage01Image, drawStage01Image } from '../../stage01Assets.js';

function drawSymbols(ctx, symbol, x, y, width, confirmed) {
  const symbols = symbol.split(' ');
  const normalColor = ctx.fillStyle;
  symbols.forEach((value, index) => {
    ctx.fillStyle = index < confirmed ? '#64ef92' : normalColor;
    ctx.fillText(
      index < confirmed ? '✓' : value,
      x + (index - (symbols.length - 1) / 2) * (width / symbols.length),
      y,
      width / symbols.length,
    );
  });
}

// Corners around the one robot that reacts to the button.
function drawSelection(ctx, block) {
  const size = stage01Config.interactionVisuals.robotSize,
    middle = block.x + block.w / 2,
    bottom = block.y + block.h - 2,
    top = bottom - size * 0.86;
  ctx.save();
  ctx.strokeStyle = '#baffed';
  ctx.shadowColor = '#64e4ff';
  ctx.shadowBlur = 8;
  ctx.lineWidth = 3;
  for (const side of [-1, 1])
    for (const [y, down] of [
      [top, 1],
      [bottom, -1],
    ]) {
      const x = middle + side * 33;
      ctx.beginPath();
      ctx.moveTo(x - side * 10, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + down * 10);
      ctx.stroke();
    }
  ctx.restore();
}

function drawTerminal(ctx, rect, symbol, active, confirmed = 0, error = false) {
  const isScreen = rect.w > 50;
  const image = stage01Image(isScreen ? 'symbol_screen' : 'symbol_robot');
  ctx.save();
  if (active || error) {
    ctx.shadowColor = error ? '#ff4058' : '#64e4ff';
    ctx.shadowBlur = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? 12
      : 12 + Math.sin(performance.now() / 450) * 3;
  }
  if (image) {
    const size = isScreen
      ? stage01Config.interactionVisuals.terminalSize
      : stage01Config.interactionVisuals.robotSize;
    const frame = {
      x: rect.x + rect.w / 2 - size / 2,
      y: rect.y + rect.h - size * stage01Config.interactionVisuals.spriteHeightRatio,
      w: size,
      h: size,
    };
    drawStage01Image(ctx, image, frame);
    // Source coordinates: screen display center 50% / 32%; robot chest 49% / 50%.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${isScreen ? 20 : 18}px monospace`;
    ctx.fillStyle = active ? '#baffed' : '#ffe0a5';
    ctx.shadowColor = '#08161a';
    ctx.shadowBlur = 3;
    const scale = Math.min(frame.w / image.naturalWidth, frame.h / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    if (error) {
      ctx.save();
      ctx.fillStyle = '#b8263a';
      ctx.shadowColor = '#ff4058';
      ctx.shadowBlur = 14;
      ctx.fillRect(
        frame.x + (size - width) / 2 + width * 0.385,
        frame.y + (size - height) / 2 + height * 0.5 - 11,
        width * 0.21,
        22,
      );
      ctx.restore();
    }
    drawSymbols(
      ctx,
      symbol,
      frame.x + (size - width) / 2 + width * (isScreen ? 0.5 : 0.49),
      frame.y + (size - height) / 2 + height * (isScreen ? 0.32 : 0.5),
      width * (isScreen ? 0.44 : 0.21),
      confirmed,
    );
  } else {
    machine(ctx, rect, '', active ? 'ONLINE' : 'OFF');
    if (error) {
      ctx.fillStyle = '#b8263a';
      ctx.fillRect(rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6);
    }
    ctx.fillStyle = active ? '#87d4a2' : '#c2b791';
    ctx.font = 'bold 21px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawSymbols(ctx, symbol, rect.x + rect.w / 2, rect.y + rect.h / 2, rect.w * 0.8, confirmed);
  }
  ctx.restore();
}

export function drawSymbolPuzzle(ctx, puzzle, players) {
  const reader = players.find((player) => player.abilities.readHint);

  // Toont de geheime code alleen zolang de lezer bij de clue staat
  const clueVisible =
    puzzle.clue.state === 'READ' && reader !== undefined && near(reader, puzzle.clue, 25);

  drawTerminal(
    ctx,
    puzzle.clue,
    clueVisible || puzzle.matchIndex > 0 ? puzzle.clue.symbol : '···',
    clueVisible || (reader !== undefined && puzzle.clue.canRead(reader)),
    puzzle.matchIndex,
  );

  // Tekent de drie symboolblokken
  const selected = puzzle.selectedBlock(players);
  puzzle.symbolBlocks.forEach((block) => {
    drawTerminal(
      ctx,
      block,
      block.symbol,
      block === selected,
      block.state === 'ON' ? 1 : 0,
      puzzle.ping?.block === block,
    );
  });
  if (selected) drawSelection(ctx, selected);

  // Tekent de voortgang van de ingevoerde symboolcode
  for (let i = 0; i < puzzle.code.length; i++) {
    const x = symbolPuzzleConfig.progress.x + i * 12;
    const y = symbolPuzzleConfig.progress.y - 7;
    ctx.fillStyle = '#19292b';
    ctx.fillRect(x, y, 8, 6);
    ctx.fillStyle = i < puzzle.matchIndex ? '#9af1ce' : '#536368';
    ctx.fillRect(x + 1, y + 1, 6, 4);
  }
}
