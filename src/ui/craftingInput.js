import { benchFrame } from '../stages/stage02/crafting/craftingConfig.js';

export function craftingPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const frame = benchFrame({ width: canvas.width, height: canvas.height });
  return {
    x: (((event.clientX - rect.left) * canvas.width) / rect.width - frame.x) / frame.scale,
    y: (((event.clientY - rect.top) * canvas.height) / rect.height - frame.y) / frame.scale,
  };
}

// Click-to-carry has no held-button lifecycle: pointer capture is intentionally unnecessary.
export function bindCraftingInput(canvas, getStage, isPlaying, clearInput, target = window) {
  const listeners = [];
  const listen = (element, type, fn) => {
    element.addEventListener(type, fn, { capture: true });
    listeners.push(() => element.removeEventListener(type, fn, { capture: true }));
  };
  // The plank bench, or Stage 2's pipe-cleaning window (mouse belongs to Agility there).
  const active = () => {
    if (!isPlaying()) return null;
    const stage = getStage();
    if (stage?.crafting?.visible) return stage.crafting;
    if (stage?.worldInteraction) return stage.worldInteraction;
    return stage?.temple?.unclog?.visible ? stage.temple.unclog : null;
  };
  const consume = (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  listen(canvas, 'pointerdown', (event) => {
    const craft = active();
    if (!craft) return;
    consume(event);
    if (event.isPrimary === false) return;
    if (event.button === 2) {
      craft.cancelPointer(craft.pointerOwner);
      return;
    }
    if (event.button !== 0) return;
    // Strength keeps its held rope keys while Agility clicks in the pipe window.
    if (craft.kind !== 'unclog' && craft.kind !== 'entrance-glyph') clearInput();
    craft.pointerDown(craft.pointerPoint?.(canvas, event) ?? craftingPoint(canvas, event));
  });
  listen(canvas, 'pointermove', (event) => {
    const craft = active();
    if (!craft) return;
    consume(event);
    if (event.isPrimary !== false)
      craft.pointerMove(craft.pointerPoint?.(canvas, event) ?? craftingPoint(canvas, event));
  });
  listen(canvas, 'pointerup', (event) => {
    const craft = active();
    if (!craft) return;
    consume(event);
    if (craft.kind === 'unclog') craft.pointerUp();
  });
  listen(canvas, 'pointercancel', () => {
    getStage()?.crafting?.cancelPointer();
    getStage()?.temple?.unclog?.cancelPointer();
  });
  listen(canvas, 'contextmenu', (event) => {
    if (active()) consume(event);
  });
  listen(target, 'keydown', (event) => {
    const stage = getStage(),
      craft = stage?.crafting;
    if (
      isPlaying() &&
      craft?.busy &&
      event.code === 'Escape' &&
      stage.players[craft.owner]?.inputMethod?.type !== 'controller'
    ) {
      consume(event);
      craft.close();
      clearInput();
    }
  });
  // Releasing the mouse outside the canvas still stops Agility's tool.
  listen(target, 'pointerup', () => getStage()?.temple?.unclog?.pointerUp?.());
  listen(target, 'blur', () => {
    getStage()?.crafting?.cancelPointer();
    getStage()?.temple?.unclog?.cancelPointer();
  });
  return {
    destroy() {
      getStage()?.crafting?.cancelPointer();
      listeners.forEach((remove) => remove());
    },
  };
}
