import { assetUrl } from '../../core/assetUrl.js';
import { getCharacterImage } from '../../entities/player/characterAssets.js';

// Optional replacement art for the drawn Stage 2 placeholders. Drop a PNG/WebP at one of
// these paths (or change the path) to replace a drawing; gameplay sizes stay in GATE/INTRO_RUNES.
// Missing or failed images fall back to the canvas drawings automatically.
export const STAGE2_POWER_ASSETS = {
  runeAgility: assetUrl('/assets/images/stage2/powers/rune-agility.png'),
  runeStrength: assetUrl('/assets/images/stage2/powers/rune-strength.png'),
  temple: assetUrl('/assets/images/stage2/gate/temple-gate.png'),
  door: assetUrl('/assets/images/stage2/gate/gate-door.png'),
  block: assetUrl('/assets/images/stage2/gate/stone-block.png'),
  shrinkRune: assetUrl('/assets/images/stage2/gate/shrink-rune.png'),
  lever: assetUrl('/assets/images/stage2/gate/lever.png'),
  lock: assetUrl('/assets/images/stage2/gate/lock-mechanism.png'),
  boulder: assetUrl('/assets/images/stage2/maze/boulder.png'),
  diamond: assetUrl('/assets/images/stage2/maze/green-diamond.png'),
  beetle: assetUrl('/assets/images/stage2/maze/beetle.png'),
  windStone: assetUrl('/assets/images/stage2/windtemple/stone.png'),
  windLedge: assetUrl('/assets/images/stage2/windtemple/ledge.png'),
  windLier: assetUrl('/assets/images/stage2/windtemple/lier.png'),
};

export function drawAsset(ctx, key, rect, fallback) {
  const image = getCharacterImage(STAGE2_POWER_ASSETS[key]);
  if (image) ctx.drawImage(image, rect.x, rect.y, rect.w, rect.h);
  else fallback();
}
