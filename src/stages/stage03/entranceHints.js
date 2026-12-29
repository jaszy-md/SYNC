import { inReach } from '../../shared/gate/forgottenGate.js';
import { ENTRANCE as E } from './foundationLayout.js';
import { GLYPH } from './entranceGlyph.js';

// The control tip of one player at the closed entrance. A key only appears when pressing it
// does something; the reader who depends on the lever gets the waiting sign instead.
// Beside the wall panel, so that the tip never covers the relief itself.
const PANEL_TIP = { x: GLYPH.frame.x - 17, y: 2530 };
export function entranceHint(s, id) {
  const { glyph, failure, done } = s.entrance,
    p = s.players[id];
  if (!s.powers.granted || failure || done || s.respawns[id]?.active) return null;
  if (id === 0) {
    if (glyph.solved || glyph.visible || !glyph.canRead(s)) return null;
    if (glyph.approaching) return { state: 'waiting', at: PANEL_TIP };
    if (glyph.phase === 'slide' && glyph.atPanel(s))
      return { at: PANEL_TIP, ...(glyph.charge > 0.15 ? {} : { state: 'waiting' }) };
    return glyph.atDoor(s) ? { object: GLYPH.interaction } : null;
  }
  const object = glyph.solved ? E.wheel : E.lever;
  return p.grounded && inReach(p, object, 24) ? { object } : null;
}

// Channel in the floor from the lever to the wall panel: empty while the choice waits, and
// filled with energy as soon as the partner pumps.
export function drawLeverChannel(ctx, s) {
  const g = s.entrance.glyph;
  if (g.phase !== 'slide' || s.entrance.done) return;
  const from = E.lever.x + E.lever.w / 2,
    to = GLYPH.frame.x + GLYPH.frame.w / 2,
    y = 2607,
    still = s.motion?.matches,
    level = g.solved ? 1 : Math.min(1, g.charge * 2.5);
  const line = (end, color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(from, 2598);
    ctx.lineTo(from, y);
    ctx.lineTo(end, y);
    if (end === to) ctx.lineTo(to, 2584);
    ctx.stroke();
  };
  ctx.save();
  ctx.lineJoin = 'round';
  line(to, '#33291a', 8);
  line(to, '#6d5b38', 4);
  if (level > 0) {
    ctx.shadowColor = '#69cdd7';
    ctx.shadowBlur = 10;
    line(level === 1 ? to : from + (to - from) * level, '#83e6ee', 4);
  } else {
    // Sparks leave the lever and die out: this is where the energy has to come from.
    for (let i = 0; i < 4; i++) {
      const t = still ? i / 4 : (s.time * 0.45 + i / 4) % 1;
      ctx.globalAlpha = (1 - t) * 0.9;
      ctx.fillStyle = '#b79bff';
      ctx.fillRect(from + (to - from) * t - 5, y - 2, 10, 4);
    }
  }
  ctx.restore();
}
