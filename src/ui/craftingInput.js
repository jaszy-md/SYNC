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
  const active = () => (isPlaying() && getStage()?.crafting?.visible ? getStage().crafting : null);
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
      craft.cancelPointer();
      return;
    }
    if (event.button !== 0) return;
    clearInput();
    craft.pointerDown(craftingPoint(canvas, event));
  });
  listen(canvas, 'pointermove', (event) => {
    const craft = active();
    if (!craft) return;
    consume(event);
    if (event.isPrimary !== false) craft.pointerMove(craftingPoint(canvas, event));
  });
  listen(canvas, 'pointerup', (event) => {
    if (active()) consume(event);
  });
  listen(canvas, 'pointercancel', () => getStage()?.crafting?.cancelPointer());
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
  listen(target, 'blur', () => getStage()?.crafting?.cancelPointer());
  return {
    destroy() {
      getStage()?.crafting?.cancelPointer();
      listeners.forEach((remove) => remove());
    },
  };
}
