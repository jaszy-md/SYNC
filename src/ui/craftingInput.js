import { benchFrame } from '../stages/stage02/crafting/craftingConfig.js';

export function craftingPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const frame = benchFrame({ width: canvas.width, height: canvas.height });
  return {
    x: (((event.clientX - rect.left) * canvas.width) / rect.width - frame.x) / frame.scale,
    y: (((event.clientY - rect.top) * canvas.height) / rect.height - frame.y) / frame.scale,
  };
}

// One binding for the canvas lifetime; resetting a stage only replaces its model.
export function bindCraftingInput(canvas, getStage, isPlaying, clearInput, target = window) {
  let captured = null;
  let activeCraft = null;
  const listeners = [];
  const listen = (element, type, fn) => {
    element.addEventListener(type, fn, { capture: true });
    listeners.push(() => element.removeEventListener(type, fn, { capture: true }));
  };
  const release = () => {
    const pointer = captured;
    captured = null;
    activeCraft = null;
    if (pointer !== null && canvas.hasPointerCapture?.(pointer))
      canvas.releasePointerCapture(pointer);
  };
  const consume = (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  listen(canvas, 'pointerdown', (event) => {
    const craft = getStage()?.crafting;
    if (!isPlaying() || !craft?.visible) return;
    consume(event);
    if (event.button !== 0 || captured !== null) return;
    clearInput();
    activeCraft = craft;
    captured = event.pointerId;
    canvas.setPointerCapture?.(captured);
    craft.pointerDown(craftingPoint(canvas, event));
  });
  listen(canvas, 'pointermove', (event) => {
    const craft = getStage()?.crafting;
    if (!isPlaying() || !craft?.visible) return;
    consume(event);
    if (captured !== null && captured !== event.pointerId) return;
    craft.pointerMove(craftingPoint(canvas, event), event.timeStamp);
  });
  listen(canvas, 'pointerup', (event) => {
    const craft = getStage()?.crafting;
    if (captured !== event.pointerId) return;
    consume(event);
    if (isPlaying() && craft === activeCraft && craft?.visible) craft.pointerUp();
    else activeCraft?.cancelPointer();
    release();
  });
  listen(canvas, 'pointercancel', () => {
    activeCraft?.cancelPointer();
    release();
  });
  listen(canvas, 'lostpointercapture', () => {
    activeCraft?.cancelPointer();
    release();
  });
  listen(canvas, 'contextmenu', (event) => {
    if (isPlaying() && getStage()?.crafting?.visible) consume(event);
  });
  listen(target, 'keydown', (event) => {
    const craft = getStage()?.crafting;
    if (isPlaying() && craft?.busy && event.code === 'Escape') {
      consume(event);
      craft.close();
      clearInput();
      release();
    }
  });
  listen(target, 'blur', () => {
    getStage()?.crafting?.cancelPointer();
    release();
  });
  return {
    destroy() {
      activeCraft?.cancelPointer();
      release();
      listeners.forEach((remove) => remove());
    },
  };
}
