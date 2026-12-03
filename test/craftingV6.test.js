import test from 'node:test';
import assert from 'node:assert/strict';
import { readPng } from '../test-support/pngImage.js';
import { PlankCrafting } from '../src/stages/stage02/crafting/plankCrafting.js';
import { CRAFT_ASSETS } from '../src/stages/stage02/crafting/assetConfig.js';
import { CRAFT_UI as UI } from '../src/stages/stage02/crafting/visualConfig.js';
import { benchFrame, CLOSE } from '../src/stages/stage02/crafting/craftingConfig.js';
import { assetLayout } from '../src/stages/stage02/crafting/assetGeometry.js';
import { drawCrafting } from '../src/stages/stage02/crafting/craftingView.js';
import {
  drawDecorativeFrame,
  drawCloseButton,
  drawProgression,
  progressionState,
  trackerNodes,
} from '../src/stages/stage02/crafting/craftingChrome.js';
import { preloadImage } from '../src/entities/player/characterAssets.js';
import { placeCraftPart } from '../test-support/crafting.js';

function recorder() {
  const calls = [];
  return new Proxy(
    { calls, globalAlpha: 1 },
    {
      get(o, k) {
        return k in o ? o[k] : (...args) => calls.push([k, ...args]);
      },
      set(o, k, v) {
        o[k] = v;
        calls.push(['set', k, v]);
        return true;
      },
    },
  );
}
function open() {
  const craft = new PlankCrafting();
  craft.open({ id: 0 });
  craft.update(1.7);
  return craft;
}
test('supplied frame keeps its transparent opening, foliage canvas and native aspect at every viewport', () => {
  const png = readPng(new URL('../public' + CRAFT_ASSETS.frame, import.meta.url));
  assert.deepEqual([png.width, png.height], [1672, 941]);
  assert.equal(png.alpha(0, 0), 0);
  assert.equal(png.alpha(836, 470), 0);
  assert.ok(png.alpha(836, 70) > 240);
  assert.ok(Math.abs(UI.frame.w / UI.frame.h - png.width / png.height) < 1e-10);
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [1280, 720],
    [900, 600],
    [640, 480],
  ]) {
    const f = benchFrame({ width, height }),
      r = UI.frame;
    assert.ok(f.x + r.x * f.scale > 0 && f.y + r.y * f.scale > 0);
    assert.ok(f.x + (r.x + r.w) * f.scale < width && f.y + (r.y + r.h) * f.scale < height);
  }
  for (const point of [
    { x: 28, y: 140 },
    { x: 932, y: 448 },
    { x: CLOSE.x + CLOSE.w / 2, y: CLOSE.y + CLOSE.h / 2 },
  ]) {
    const x = ((point.x - UI.frame.x) / UI.frame.w) * png.width;
    const y = ((point.y - UI.frame.y) / UI.frame.h) * png.height;
    assert.equal(png.alpha(x, y), 0, 'interactive content lies inside the clear opening');
  }
});
test('decorative frame falls back without an image loader; the loaded frame uses the entire source canvas', async (t) => {
  let ctx = recorder();
  drawDecorativeFrame(ctx);
  assert.equal(
    ctx.calls.some((c) => c[0] === 'drawImage'),
    false,
  );
  assert.ok(ctx.calls.some((c) => c[0] === 'fillRect'));
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'Image');
  t.after(() =>
    saved ? Object.defineProperty(globalThis, 'Image', saved) : delete globalThis.Image,
  );
  Object.defineProperty(globalThis, 'Image', {
    configurable: true,
    value: class {
      naturalWidth = 1672;
      naturalHeight = 941;
      set src(path) {
        this.path = path;
        this.onload();
      }
    },
  });
  await preloadImage(CRAFT_ASSETS.frame);
  ctx = recorder();
  drawDecorativeFrame(ctx);
  const draw = ctx.calls.find((c) => c[0] === 'drawImage');
  assert.equal(draw.length, 6);
  assert.deepEqual(draw.slice(2), [UI.frame.x, UI.frame.y, UI.frame.w, UI.frame.h]);
});
test('tracker nodes share dimensions, contain aspect-preserving original assets and connect at their centres', () => {
  const nodes = trackerNodes();
  assert.equal(nodes.length, 4);
  assert.deepEqual(
    nodes.map((n) => n.icon.kind),
    ['plankA', 'connector', 'nail', 'hammer'],
  );
  for (const n of nodes) {
    assert.equal(n.w, UI.tracker.w);
    assert.equal(n.h, UI.tracker.h);
    const icon = assetLayout(n.icon.kind, n.icon.w, n.icon.h);
    assert.ok(icon.w < n.w && icon.h < n.h);
  }
  const ctx = recorder();
  drawProgression(ctx, { state: 'planks', stepIndex: 0, age: 1 }, false);
  for (const n of nodes.slice(0, 3))
    assert.ok(ctx.calls.some((c) => c[0] === 'moveTo' && c[1] === n.x + n.w / 2 && c[2] === n.y));
});
test('tracker confirms the previous step, fills its connection then activates the next; reduced motion is immediate', () => {
  const craft = { state: 'connectors', stepIndex: 1, age: 0 };
  assert.deepEqual(progressionState(craft), { active: 1, check: 0, connection: 0, activation: 0 });
  craft.age = 0.2;
  let s = progressionState(craft);
  assert.equal(s.check, 1);
  assert.ok(s.connection > 0 && s.connection < 1);
  assert.equal(s.activation, 0);
  craft.age = 1;
  s = progressionState(craft);
  assert.equal(s.connection, 1);
  assert.equal(s.activation, 1);
  craft.age = 0;
  assert.equal(progressionState(craft, true).activation, 1);
  assert.equal(progressionState({ state: 'complete', stepIndex: -1, age: 1 }).active, 4);
  const ctx = recorder();
  drawProgression(ctx, { ...craft, age: 1 }, false);
  const check = ctx.calls.find((c) => c[0] === 'translate');
  const first = trackerNodes()[0];
  assert.ok(check[1] > first.x - first.w / 2 && check[1] < first.x + first.w / 2);
  assert.ok(check[2] > first.y - first.h / 2 && check[2] < first.y + first.h / 2);
});
test('hammer removes target rings and circular hit counters while nail placement keeps its dashed hole contours', () => {
  const craft = open();
  craft.opacity = 1;
  craft.state = 'hammer';
  craft.hammer.state = 'ready';
  craft.hammer.target = craft.nails[0];
  let ctx = recorder();
  drawCrafting(ctx, craft, { width: 1200, height: 660 });
  assert.equal(
    ctx.calls.some((c) => c[0] === 'arc' && (c[3] === 7 || c[2] === 466)),
    false,
  );
  craft.hammer.state = 'available';
  craft.state = 'nails';
  ctx = recorder();
  drawCrafting(ctx, craft, { width: 1200, height: 660 });
  assert.ok(ctx.calls.some((c) => c[0] === 'arc' && c[3] === 5));
});
test('square close button shares its exact interaction bounds and retains placements, hover, focus and pressed feedback', () => {
  assert.equal(CLOSE.w, CLOSE.h);
  const craft = open();
  placeCraftPart(craft, craft.parts[0]);
  craft.pointerDown({ x: CLOSE.x - 1, y: CLOSE.y + CLOSE.h / 2 });
  assert.equal(craft.visible, true);
  const normal = recorder();
  craft.cursor = { x: 100, y: 100 };
  drawCloseButton(normal, craft);
  const focus = recorder();
  craft.method = { type: 'controller' };
  craft.cursor = { x: CLOSE.x + 18, y: CLOSE.y + 18 };
  drawCloseButton(focus, craft);
  assert.ok(focus.calls.some((c) => c[0] === 'set' && c[1] === 'fillStyle' && c[2] === '#bc854b'));
  craft.pointerDown({ x: CLOSE.x + 18, y: CLOSE.y + 18 });
  assert.equal(craft.visible, false);
  assert.equal(craft.parts[0].placed, true);
  assert.equal(craft.closePressedAt, craft.age);
  const pressed = recorder();
  drawCloseButton(pressed, craft);
  assert.ok(
    pressed.calls.some((c) => c[0] === 'set' && c[1] === 'fillStyle' && c[2] === '#68401f'),
  );
  craft.open({ id: 1 });
  assert.equal(craft.parts[0].placed, true);
  assert.equal(craft.closePressedAt, null);
});
