import { hammerActionPoint } from '../src/stages/stage02/crafting/hammerInteraction.js';
import { HAMMER_STORAGE } from '../src/stages/stage02/crafting/craftingConfig.js';

export const simulatedPad = (index, id = 'Xbox 045e') => ({
  index,
  id,
  connected: true,
  axes: [0, 0, 0, 0],
  buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
});

// Test-only physical-input pilot: it never changes parts, cursor, progress, or player positions.
export class CraftingPilot {
  constructor(primary, partner) {
    this.primary = primary;
    this.partner = partner;
    this.release = false;
    this.crossing = false;
    this.done = false;
  }
  press(pad, button) {
    pad.buttons[button].pressed = true;
    this.release = true;
  }
  update(stage) {
    for (const pad of [this.primary, this.partner]) {
      pad.axes.fill(0);
      pad.buttons.forEach((button) => (button.pressed = false));
    }
    if (this.done) return;
    if (this.release) {
      this.release = false;
      return;
    }
    const craft = stage.crafting;
    if (craft.state === 'available') {
      this.press(this.primary, 2);
      return;
    }
    if (craft.state === 'intro' || craft.state === 'complete') return;
    if (craft.state === 'delivered') {
      if (stage.plank.state === 'consumed') {
        this.done = true;
        return;
      }
      if (['placed', 'breaking'].includes(stage.plank.state)) {
        const player = stage.players[1];
        if (player.x >= 626 && player.grounded) {
          return;
        }
        this.partner.axes[0] = 1;
        if (!this.crossing) {
          this.partner.buttons[0].pressed = true;
          this.crossing = true;
        }
      }
      return;
    }
    if (!craft.visible || craft.hammer.strike || craft.hammer.transition) return;
    let target;
    if (craft.state === 'hammer') {
      target = craft.hammer.selected ? hammerActionPoint(craft.hammer) : HAMMER_STORAGE;
    } else
      target = craft.held
        ? craft.held.part.target
        : craft.parts.find((part) => part.phase === craft.state && !part.placed);
    const dx = target.x - craft.cursor.x,
      dy = target.y - craft.cursor.y;
    const distance = Math.hypot(dx, dy);
    if (distance < (craft.method.type === 'keyboard' ? 1.9 : 0.8)) {
      this.press(this.primary, 0);
      return;
    }
    const strength = Math.min(1, Math.max(0.45, distance / 90));
    this.primary.axes[0] = (dx / distance) * strength;
    this.primary.axes[1] = (dy / distance) * strength;
  }
}
