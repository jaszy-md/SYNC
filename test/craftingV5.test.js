import test from 'node:test';
import assert from 'node:assert/strict';
import { PlankCrafting } from '../src/stages/stage02/crafting/plankCrafting.js';
import { HAMMER_STORAGE } from '../src/stages/stage02/crafting/craftingConfig.js';
import { hammerActionPoint, hitHammer } from '../src/stages/stage02/crafting/hammerInteraction.js';
import { nailHeadPoint } from '../src/stages/stage02/crafting/assetGeometry.js';
import { drawCrafting, stepGlow } from '../src/stages/stage02/crafting/craftingView.js';
import { placeCraftPart, settleHammer } from '../test-support/crafting.js';
import { WORLD } from '../src/stages/stage02/stage02Layout.js';

function ready() {
  const craft = new PlankCrafting();
  craft.open({ id: 0 });
  craft.update(1.7);
  for (const phase of ['planks', 'connectors', 'nails'])
    for (const part of craft.parts.filter((p) => p.phase === phase)) placeCraftPart(craft, part);
  craft.pointerDown(HAMMER_STORAGE);
  settleHammer(craft);
  return craft;
}
test('active nail never strikes; another nail only selects; the visible hammer causes one impact', () => {
  const craft = ready();
  craft.pointerDown(nailHeadPoint(craft.nails[0]));
  assert.equal(craft.hammer.strike, null);
  craft.pointerDown(nailHeadPoint(craft.nails[2]));
  assert.equal(craft.hammer.target, craft.nails[2]);
  assert.equal(craft.hammer.state, 'moving-to-target');
  craft.pointerDown(hammerActionPoint(craft.hammer));
  assert.equal(craft.hammer.strike, null);
  settleHammer(craft);
  craft.pointerDown(nailHeadPoint(craft.nails[2]));
  assert.equal(craft.hammer.strike, null);
  const point = hammerActionPoint(craft.hammer);
  assert.equal(hitHammer(point, craft.hammer), true);
  craft.pointerMove(point);
  assert.equal(craft.hover, 'active-hammer');
  craft.pointerDown(point);
  const strike = craft.hammer.strike;
  for (let i = 0; i < 8; i++) craft.pointerDown(point);
  assert.equal(craft.hammer.strike, strike);
  craft.update(0.17);
  assert.equal(craft.nails[2].hits, 0);
  craft.update(0.01);
  assert.equal(craft.nails[2].hits, 1);
});
test('hammer requires an incomplete target and its rotated alpha silhouette is the action region', () => {
  const craft = ready();
  const point = hammerActionPoint(craft.hammer);
  assert.equal(hitHammer({ x: point.x, y: point.y + 80 }, craft.hammer), false);
  craft.hammer.target = null;
  craft.pointerDown(point);
  assert.equal(craft.hammer.strike, null);
  craft.hammer.target = craft.nails[0];
  craft.hammer.target.hits = 3;
  craft.pointerDown(point);
  assert.equal(craft.hammer.strike, null);
});
test('controller arrival puts its cursor on the hammer and the same action logic respects the owner', () => {
  const craft = ready();
  craft.cancelPointer();
  settleHammer(craft);
  craft.method = { type: 'controller' };
  craft.cursor = { ...HAMMER_STORAGE };
  craft.activate();
  settleHammer(craft);
  const point = hammerActionPoint(craft.hammer);
  assert.equal(craft.cursor.x, point.x);
  assert.equal(craft.cursor.y, point.y);
  const command = { player: 1, method: { type: 'controller' }, primary: true };
  craft.handleControls(1 / 120, command);
  assert.equal(craft.hammer.strike, null);
  craft.handleControls(1 / 120, { ...command, player: 0 });
  assert.ok(craft.hammer.strike);
});
test('every phase shows only the crossing title and close icon, with pictorial progress and no labels or instructions', () => {
  const craft = ready();
  for (const state of ['planks', 'connectors', 'nails', 'hammer', 'complete']) {
    const text = [];
    const ctx = new Proxy(
      { globalAlpha: 1 },
      {
        get(o, k) {
          return k in o
            ? o[k]
            : (...args) => {
                if (k === 'fillText') text.push(args[0]);
              };
        },
      },
    );
    craft.state = state;
    craft.opacity = 1;
    drawCrafting(ctx, craft, WORLD);
    assert.deepEqual(text, [
      state === 'complete' ? 'Oversteekplanken klaar' : 'Oversteekplanken',
      '×',
    ]);
  }
});
test('each step begins with three stronger pulses then settles; reduced motion stays steady', () => {
  for (const peak of [0, 0.7, 1.4]) assert.ok(stepGlow(peak) > stepGlow(peak + 0.35) + 0.15);
  assert.ok(stepGlow(0) > stepGlow(3));
  assert.equal(stepGlow(0, true), stepGlow(1, true));
  const craft = new PlankCrafting();
  craft.open({ id: 0 });
  craft.update(1.7);
  craft.update(8);
  for (const part of craft.parts.filter((p) => p.phase === 'planks')) placeCraftPart(craft, part);
  assert.equal(craft.age, 0);
  assert.equal(craft.state, 'connectors');
});
