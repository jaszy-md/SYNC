import { assetUrl } from '../../../core/assetUrl.js';
import { getCharacterImage, preloadImage } from '../../../entities/player/characterAssets.js';

const FOLDER = assetUrl('/assets/images/stage03/tomb/');
// Visible part of every supplied PNG; the files themselves stay untouched.
export const TOMB_IMAGES = {
  chamber: { file: 'chamber-background.png', x: 0, y: 0, w: 1672, h: 941, texture: 941 },
  mummyFront: { file: 'mummy-front.png', x: 328, y: 15, w: 461, h: 1344, texture: 420 },
  mummySide: { file: 'mummy-side.png', x: 121, y: 19, w: 884, h: 1309, texture: 420 },
  coffin: { file: 'sarcophagus-base.png', x: 0, y: 0, w: 379, h: 869, texture: 600 },
  lid: { file: 'sarcophagus-lid.png', x: 0, y: 0, w: 385, h: 866, texture: 600 },
  staff: { file: 'sun-staff.png', x: 262, y: 5, w: 401, h: 1658, texture: 420 },
};
const textures = new Map();

export const preloadTombImages = () =>
  typeof Image === 'undefined'
    ? Promise.resolve()
    : Promise.all(Object.values(TOMB_IMAGES).map(({ file }) => preloadImage(FOLDER + file)));

// Scale once in halves: drawing a 1300 px sprite at 140 px directly looks grainy.
export function tombTexture(id) {
  if (textures.has(id)) return textures.get(id);
  const crop = TOMB_IMAGES[id],
    image = getCharacterImage(FOLDER + crop.file);
  if (!image || typeof document === 'undefined') return null;
  let source = image,
    { x, y, w, h } = crop;
  do {
    const scale = Math.max(0.5, crop.texture / h),
      canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const g = canvas.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(source, x, y, w, h, 0, 0, canvas.width, canvas.height);
    source = canvas;
    x = y = 0;
    w = canvas.width;
    h = canvas.height;
  } while (h > crop.texture + 1);
  textures.set(id, source);
  return source;
}
export function drawTombImage(ctx, id, x, y, w, h) {
  const texture = tombTexture(id);
  if (texture) ctx.drawImage(texture, x, y, w, h);
  return !!texture;
}
export const tombWidth = (id, height) => (TOMB_IMAGES[id].w / TOMB_IMAGES[id].h) * height;
