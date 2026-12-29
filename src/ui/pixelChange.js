// The change of graphics: the next world first appears in big sand-coloured pixels of this
// game. From the point of the pyramid outwards every pixel splits and takes its real colour,
// until the picture is sharp.
// Film frames are never read back: reading one costs more time than a whole frame may take.
import { isWide } from './wideScreen.js';

const LEVELS = 4;
const TINT = [0.95, 0.7, 0.32, 0];
export const STEP = 0.5;
export const SPREAD = 1.1;
const clamp = (v) => Math.max(0, Math.min(1, v));
const noise = (n) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};
// Which size a pixel has reached, and how far it is within that step. 4 is the sharp picture.
export function pixelStage(age, distance, random = 0) {
  const steps = Math.max(0, (age - distance * SPREAD - random * 0.3) / STEP),
    level = Math.min(LEVELS, Math.floor(steps));
  return { level, within: level === LEVELS ? 1 : steps - level };
}
export const PIXEL_CHANGE_TIME = SPREAD + 0.3 + STEP * LEVELS;

export function createPixelChange(doc) {
  const layer = () => {
    const canvas = doc.createElement('canvas');
    return { canvas, g: canvas.getContext('2d') };
  };
  const resize = ({ canvas }, width, height) => {
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
  };
  const layers = Array.from({ length: LEVELS }, layer),
    // One dot per pixel block: where a level shows, and where a block lights up.
    masks = Array.from({ length: LEVELS + 1 }, layer),
    cut = layer();
  let filled = false;

  function tint({ canvas, g }, amount) {
    // The next world is dark; sand is not. Lift the light first, then give it one colour.
    for (const [mode, color] of [
      ['lighter', '#1c1c1c'],
      ['color-dodge', '#5a5a5a'],
      ['color', '#bd8a4a'],
    ]) {
      g.globalAlpha = amount;
      g.globalCompositeOperation = mode;
      g.fillStyle = color;
      g.fillRect(0, 0, canvas.width, canvas.height);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
  function sample(source, w, h, zoom, unit, cols, rows) {
    // Finest first; every next size is the average of the previous one.
    for (let level = LEVELS - 1; level >= 0; level--) {
      const { g } = layers[level],
        width = cols << level,
        height = rows << level;
      resize(layers[level], width, height);
      g.imageSmoothingEnabled = true;
      if (level < LEVELS - 1) g.drawImage(layers[level + 1].canvas, 0, 0, width, height);
      else {
        // The same crop as the film on the page behind it (object-fit: cover).
        const sw = source.videoWidth || source.naturalWidth,
          sh = source.videoHeight || source.naturalHeight,
          wide = isWide(w, h),
          scale = ((wide ? h / sh : Math.max(w / sw, h / sh)) * zoom) / unit,
          pw = sw * scale,
          ph = sh * scale,
          x = w / unit / 2 - pw / 2,
          y = h / unit / 2 - ph / 2;
        // On a very wide page mirrored pictures continue on both sides.
        for (const side of wide ? [-1, 1] : []) {
          g.save();
          g.translate(x + pw / 2 + side * pw, y);
          g.scale(-1, 1);
          g.drawImage(source, -pw / 2, 0, pw, ph);
          g.restore();
        }
        g.drawImage(source, x, y, pw, ph);
      }
    }
    for (let level = 0; level < LEVELS; level++) if (TINT[level]) tint(layers[level], TINT[level]);
    filled = true;
  }
  return {
    draw(ctx, source, { w, h, zoom, age, tip }) {
      const unit = Math.max(3, Math.round(Math.min(w, h) / 190)),
        size = unit * 8,
        cols = Math.ceil(w / size),
        rows = Math.ceil(h / size),
        width = cols * size,
        height = rows * size,
        reach = Math.hypot(Math.max(tip.x, w - tip.x), Math.max(tip.y, h - tip.y));
      if (source) sample(source, w, h, zoom, unit, cols, rows);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (!filled) {
        // No picture yet: plain sand, never the game that just broke open.
        ctx.globalAlpha = 1 - clamp(age / PIXEL_CHANGE_TIME);
        ctx.fillStyle = '#5c3820';
        ctx.fillRect(0, 0, w, h);
      } else if (age <= 0) ctx.drawImage(layers[0].canvas, 0, 0, width, height);
      else {
        const dots = masks.map((mask) => {
          resize(mask, cols, rows);
          return mask.g.createImageData(cols, rows);
        });
        const used = new Set();
        for (let row = 0, i = 0; row < rows; row++)
          for (let col = 0; col < cols; col++, i += 4) {
            const distance =
                Math.hypot((col + 0.5) * size - tip.x, (row + 0.5) * size - tip.y) / reach,
              { level, within } = pixelStage(age, distance, noise(row * 91 + col));
            if (level === LEVELS) continue;
            used.add(level);
            // The last step fades into the film itself.
            dots[level].data[i + 3] = level === LEVELS - 1 ? 255 * (1 - within) : 255;
            if (!level || within > 0.6) continue;
            // A pixel that splits lights up for a moment.
            const glow = (1 - within / 0.6) ** 2 * (0.42 - level * 0.1);
            used.add(LEVELS);
            dots[LEVELS].data.set(level === 1 ? [255, 226, 160] : [159, 240, 255], i);
            dots[LEVELS].data[i + 3] = 255 * glow;
          }
        for (const level of [...used].sort()) {
          masks[level].g.putImageData(dots[level], 0, 0);
          if (level === LEVELS) {
            ctx.drawImage(masks[level].canvas, 0, 0, width, height);
            continue;
          }
          const { canvas, g } = cut;
          resize(cut, cols * 8, rows * 8);
          g.imageSmoothingEnabled = false;
          g.globalCompositeOperation = 'copy';
          g.drawImage(layers[level].canvas, 0, 0, canvas.width, canvas.height);
          g.globalCompositeOperation = 'destination-in';
          g.drawImage(masks[level].canvas, 0, 0, canvas.width, canvas.height);
          ctx.drawImage(canvas, 0, 0, width, height);
        }
      }
      ctx.restore();
    },
  };
}

// The visible blocks of a small square picture, one colour each.
export function pixelBlocks({ data, width, height }) {
  const blocks = [];
  for (let row = 0; row < height; row++)
    for (let col = 0; col < width; col++) {
      const i = (row * width + col) * 4;
      if (data[i + 3] > 90)
        blocks.push({ col, row, color: `rgb(${data[i]}, ${data[i + 1]}, ${data[i + 2]})` });
    }
  return blocks;
}
// A character as loose pixels that blow away. `k` runs from 0 (whole) to 1 (gone).
export function drawScatter(ctx, blocks, { x, y, count, block, k, side, reach }) {
  ctx.save();
  for (const { col, row, color } of blocks) {
    const n = noise(row * 57 + col + 3),
      // The head goes first, the feet last.
      own = clamp((k - (row / count) * 0.35 - n * 0.2) / 0.45);
    if (own === 1) continue;
    const away = own * own * reach,
      sway = Math.sin(own * 5 + n * 6) * own * block,
      s = Math.ceil(block * (1 - own * 0.6));
    ctx.globalAlpha = 1 - own * own;
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(x + col * block - side * away * (0.3 + n * 0.7) + sway),
      Math.round(y + row * block - away * (0.35 + noise(n * 99) * 0.6)),
      s,
      s,
    );
  }
  ctx.restore();
}
