import { getCharacterImage } from '../../../entities/player/characterAssets.js';

// Optional replacement art for the drawn Stage 2 placeholders. Drop a PNG/WebP at one of
// these paths (or change the path) to replace a drawing; gameplay sizes stay in GATE/INTRO_RUNES.
// Missing or failed images fall back to the canvas drawings automatically.
export const STAGE2_POWER_ASSETS = {
  runeAgility: '/assets/images/stage2/powers/rune-agility.png',
  runeStrength: '/assets/images/stage2/powers/rune-strength.png',
  temple: '/assets/images/stage2/gate/temple-gate.png',
  door: '/assets/images/stage2/gate/gate-door.png',
  block: '/assets/images/stage2/gate/stone-block.png',
  shrinkRune: '/assets/images/stage2/gate/shrink-rune.png',
  lever: '/assets/images/stage2/gate/lever.png',
  lock: '/assets/images/stage2/gate/lock-mechanism.png',
  boulder: '/assets/images/stage2/maze/boulder.png',
  diamond: '/assets/images/stage2/maze/green-diamond.png',
  beetle: '/assets/images/stage2/maze/beetle.png',
  windStone: '/assets/images/stage2/windtemple/stone.png',
  windLedge: '/assets/images/stage2/windtemple/ledge.png',
  windLier: '/assets/images/stage2/windtemple/lier.png',
};

export function drawAsset(ctx, key, rect, fallback) {
  const image = getCharacterImage(STAGE2_POWER_ASSETS[key]);
  if (image) ctx.drawImage(image, rect.x, rect.y, rect.w, rect.h);
  else fallback();
}
