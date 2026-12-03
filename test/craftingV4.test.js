import { hammerActionPoint } from '../src/stages/stage02/crafting/hammerInteraction.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readPng } from '../test-support/pngImage.js';
import { PlankCrafting } from '../src/stages/stage02/crafting/plankCrafting.js';
import {
  ASSET_GEOMETRY,
  CRAFT_ASSETS,
  HAMMER_MOTION as M,
  TOOL_VISUALS,
} from '../src/stages/stage02/crafting/assetConfig.js';
import {
  assetLayout,
  assetAnchor,
  assetHitLocal,
  connectorHole,
  nailHeadPoint,
  nailVisual,
  worldAnchor,
  preloadCraftAssets,
} from '../src/stages/stage02/crafting/assetGeometry.js';
import { createCraftParts, HAMMER_STORAGE } from '../src/stages/stage02/crafting/craftingConfig.js';
import {
  hammerPose,
  impactPoint,
  hammerAnchors,
  readyPose,
} from '../src/stages/stage02/crafting/hammerInteraction.js';
import { requiredObjects, drawCrafting } from '../src/stages/stage02/crafting/craftingView.js';
import { drawCraftAsset } from '../src/stages/stage02/crafting/craftingAssets.js';
import { WORLD } from '../src/stages/stage02/stage02Layout.js';
import { placeCraftPart, settleHammer } from '../test-support/crafting.js';

const png = (kind) => readPng(new URL('../public' + CRAFT_ASSETS[kind], import.meta.url));
function ready() {
  const craft = new PlankCrafting();
  craft.open({ id: 0 });
  craft.update(1.7);
  for (const phase of ['planks', 'connectors', 'nails'])
    for (const part of craft.parts.filter((p) => p.phase === phase)) placeCraftPart(craft, part);
  return craft;
}
function equip(craft) {
  craft.pointerDown(HAMMER_STORAGE);
  settleHammer(craft);
}
function clickNail(craft, nail = craft.hammer.target) {
  craft.pointerDown(nailHeadPoint(nail));
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('all supplied PNGs have English filenames, native proportions, transparency and measured visible bounds', () => {
  for (const kind of ['hammer', 'nail', 'connector']) {
    assert.ok(fs.existsSync(new URL('../public' + CRAFT_ASSETS[kind], import.meta.url)));
    const image = png(kind),
      config = ASSET_GEOMETRY[kind];
    assert.equal(image.width, config.width);
    assert.equal(image.height, config.height);
    assert.equal(image.alpha(0, 0), 0);
    const layout = assetLayout(kind, 84, 106);
    assert.ok(Math.abs(layout.w / layout.h - config.trim.w / config.trim.h) < 1e-8);
    assert.ok(layout.w <= 84 && layout.h <= 106);
  }
  assert.equal(
    fs.existsSync(new URL('../public/assets/images/stage2/hamer.png', import.meta.url)),
    false,
  );
  assert.equal(
    fs.existsSync(new URL('../public/assets/images/stage2/spijker.png', import.meta.url)),
    false,
  );
});

test('alpha hit testing rejects transparent margins, the empty hammer surround and connector holes', () => {
  for (const kind of ['hammer', 'nail', 'connector']) {
    const image = png(kind),
      info = { ...image, trim: ASSET_GEOMETRY[kind].trim };
    const w = 84,
      h = 106,
      layout = assetLayout(kind, w, h, info);
    assert.equal(assetHitLocal(kind, { x: -w / 2, y: -h / 2 }, w, h, info), false);
    if (kind === 'hammer') {
      assert.equal(
        assetHitLocal(
          kind,
          { x: layout.x + layout.w * 0.05, y: layout.y + layout.h * 0.8 },
          w,
          h,
          info,
        ),
        false,
      );
      const grip = assetAnchor(kind, ASSET_GEOMETRY.hammer.anchors.grip, w, h);
      assert.equal(assetHitLocal(kind, grip, w, h, info), true);
    }
    if (kind === 'connector')
      for (const hole of ASSET_GEOMETRY.connector.anchors.holes) {
        assert.equal(image.alpha(hole.x * image.width, hole.y * image.height), 0);
        assert.equal(assetHitLocal(kind, assetAnchor(kind, hole, w, h), w, h, info), false);
      }
  }
});

test('connector holes are measured centres and nail targets follow both normalized anchors under rotation and scaling', () => {
  const image = png('connector');
  for (const [i, anchor] of ASSET_GEOMETRY.connector.anchors.holes.entries()) {
    assert.ok(Math.abs(anchor.x * image.width - [235.42345, 854.74678][i]) < 0.001);
    assert.ok(Math.abs(anchor.y * image.height - [171.39414, 172.39713][i]) < 0.001);
  }
  const parts = createCraftParts();
  for (const nail of parts.filter((p) => p.kind === 'nail')) {
    const connector = parts.find((p) => p.id === nail.connectorId);
    assert.ok(
      distance(nail.target, connectorHole({ ...connector, ...connector.target }, nail.holeIndex)) <
        1e-8,
    );
  }
  const pose = { x: 200, y: 300, w: 150, h: 48, angle: 0.65, scale: 0.7 };
  assert.ok(
    distance(
      connectorHole(pose, 1),
      worldAnchor(
        pose,
        assetAnchor('connector', ASSET_GEOMETRY.connector.anchors.holes[1], 150, 48),
      ),
    ) < 1e-8,
  );
});

test('nails remain upright and keep their native aspect while being occluded deeper into the wood', () => {
  const nail = createCraftParts().find((p) => p.kind === 'nail');
  let last = -Infinity;
  for (let hits = 0; hits <= 3; hits++) {
    nail.hits = hits;
    const pose = nailVisual(nail),
      head = nailHeadPoint(nail);
    assert.equal(pose.angle, 0);
    assert.equal(pose.w, TOOL_VISUALS.nail.w);
    assert.equal(pose.h, TOOL_VISUALS.nail.h);
    assert.ok(head.y > last);
    last = head.y;
    assert.ok(head.y <= nail.target.y);
    if (hits === 0) {
      const tip = worldAnchor(
        pose,
        assetAnchor('nail', ASSET_GEOMETRY.nail.anchors.tip, pose.w, pose.h),
      );
      assert.ok(distance(tip, nail.target) < 1e-8);
    }
  }
});

test('equipping animates from rack to first nail and cursor movement never moves the equipped hammer', () => {
  const craft = ready();
  craft.pointerDown(HAMMER_STORAGE);
  assert.equal(craft.hammer.equipped, true);
  assert.equal(craft.hammer.state, 'moving-to-target');
  assert.equal(craft.hammer.target, craft.nails[0]);
  const from = { ...hammerPose(craft.hammer) };
  craft.update(M.travelTime / 2);
  assert.ok(distance(from, hammerPose(craft.hammer)) > 1);
  settleHammer(craft);
  const pose = { ...hammerPose(craft.hammer) };
  craft.pointerMove({ x: 900, y: 420 });
  assert.deepEqual(hammerPose(craft.hammer), pose);
  assert.equal(craft.hammer.state, 'ready');
});

test('a different target starts travel only; actions during travel cannot strike', () => {
  const craft = ready();
  equip(craft);
  clickNail(craft, craft.nails[2]);
  assert.equal(craft.hammer.target, craft.nails[2]);
  assert.equal(craft.hammer.strike, null);
  clickNail(craft, craft.nails[2]);
  assert.equal(craft.hammer.strike, null);
  settleHammer(craft);
  craft.pointerDown(hammerActionPoint(craft.hammer));
  assert.ok(craft.hammer.strike);
  assert.equal(craft.nails[2].hits, 0);
});

test('each strike rotates the full hammer around one fixed hand pivot and face reaches the nail at impact', () => {
  for (const hits of [0, 1, 2]) {
    const craft = ready(),
      nail = craft.nails[0];
    nail.hits = hits;
    equip(craft);
    craft.pointerDown(hammerActionPoint(craft.hammer));
    const pivot = { ...hammerPose(craft.hammer) };
    const idleFace = impactPoint(pivot);
    craft.update(M.windupEnd);
    const windup = hammerPose(craft.hammer);
    assert.equal(windup.x, pivot.x);
    assert.equal(windup.y, pivot.y);
    assert.ok(impactPoint(windup).y < idleFace.y);
    assert.equal(nail.hits, hits);
    craft.update(M.impactTime - M.windupEnd);
    const impact = hammerPose(craft.hammer);
    assert.equal(impact.x, pivot.x);
    assert.equal(impact.y, pivot.y);
    assert.ok(distance(impactPoint(impact), nailHeadPoint(nail)) < 0.01);
    assert.equal(nail.hits, hits + 1);
    craft.update(0.06);
    assert.equal(hammerPose(craft.hammer).x, pivot.x);
    assert.equal(hammerPose(craft.hammer).y, pivot.y);
  }
});

test('the configured hand pivot is low on the handle and idle face stays above the nail', () => {
  assert.ok(ASSET_GEOMETRY.hammer.anchors.grip.y > 0.8);
  const nail = createCraftParts().find((p) => p.kind === 'nail');
  const pose = readyPose(nail),
    anchor = hammerAnchors();
  assert.ok(anchor.face.y < 0);
  assert.ok(impactPoint(pose).y < nailHeadPoint(nail).y - 8);
  const impact = { ...pose, angle: M.impactAngle };
  assert.ok(distance(impactPoint(impact), nailHeadPoint(nail)) < 1e-8);
});

test('a finished nail automatically retargets the next unfinished one after recovery', () => {
  const craft = ready();
  equip(craft);
  for (let i = 0; i < 3; i++) {
    craft.pointerDown(hammerActionPoint(craft.hammer));
    settleHammer(craft);
  }
  assert.equal(craft.nails[0].hits, 3);
  assert.equal(craft.hammer.target, craft.nails[1]);
  assert.equal(craft.hammer.state, 'ready');
});

test('rest height follows visual nail depth and cancel returns the tool to the rack', () => {
  const craft = ready();
  equip(craft);
  const before = { ...hammerPose(craft.hammer) };
  craft.pointerDown(hammerActionPoint(craft.hammer));
  settleHammer(craft);
  assert.ok(hammerPose(craft.hammer).y > before.y);
  craft.cancelPointer();
  assert.equal(craft.hammer.state, 'returning');
  assert.equal(craft.hammer.equipped, false);
  assert.equal(craft.held, null);
  settleHammer(craft);
  assert.equal(craft.hammer.state, 'available');
  assert.equal(craft.nails[0].hits, 1);
});

test('D-pad cycling selects a different nail without impact and respects ownership', () => {
  const craft = ready();
  equip(craft);
  const command = { player: 1, method: { type: 'controller' }, targetStep: 1, dpadActive: true };
  craft.handleControls(1 / 120, command);
  assert.equal(craft.hammer.target, craft.nails[0]);
  craft.handleControls(1 / 120, { ...command, player: 0 });
  assert.equal(craft.hammer.target, craft.nails[1]);
  assert.ok(craft.nails.every((n) => n.hits === 0));
});

test('outside clicks, completed targets and button spam cannot produce extra strikes', () => {
  const craft = ready();
  equip(craft);
  craft.pointerDown({ x: 600, y: 420 });
  assert.equal(craft.hammer.strike, null);
  craft.pointerDown(hammerActionPoint(craft.hammer));
  const strike = craft.hammer.strike;
  for (let i = 0; i < 8; i++) craft.pointerDown(hammerActionPoint(craft.hammer));
  assert.equal(craft.hammer.strike, strike);
  craft.update(M.impactTime - 0.01);
  assert.equal(craft.nails[0].hits, 0);
  craft.update(0.02);
  assert.equal(craft.nails[0].hits, 1);
  settleHammer(craft);
  assert.equal(craft.nails[0].hits, 1);
});

test('warm required-object glow disappears on placement and only current-step contours remain', () => {
  const craft = new PlankCrafting();
  craft.open({ id: 0 });
  craft.update(1.7);
  assert.deepEqual(
    requiredObjects(craft).map((p) => p.kind),
    ['plank', 'plank'],
  );
  placeCraftPart(craft, craft.parts[0]);
  assert.equal(requiredObjects(craft).length, 1);
  placeCraftPart(craft, craft.parts[1]);
  assert.ok(requiredObjects(craft).every((p) => p.kind === 'connector'));
  const calls = [];
  const ctx = new Proxy(
    { globalAlpha: 1 },
    {
      get(o, key) {
        return key in o ? o[key] : (...args) => calls.push([key, ...args]);
      },
    },
  );
  craft.opacity = 1;
  drawCrafting(ctx, craft, WORLD);
  assert.ok(calls.some(([name, a]) => name === 'setLineDash' && a.length === 2));
  assert.equal(
    calls.some(([name, , , w, h]) => name === 'strokeRect' && w === 245 && h === 48),
    false,
    'old plank contours are absent',
  );
});

test('fallback still renders when no browser image loader exists', () => {
  const calls = [];
  const ctx = new Proxy(
    { globalAlpha: 1 },
    {
      get(o, key) {
        return key in o ? o[key] : (...args) => calls.push([key, ...args]);
      },
    },
  );
  drawCraftAsset(ctx, 'hammer', 0, 0, 84, 106);
  assert.ok(calls.some(([name]) => name === 'fillRect'));
  assert.equal(
    calls.some(([name]) => name === 'drawImage'),
    false,
  );
});

test('asset manager loads the supplied tools and decorative frame and rendering uses source trim with aspect-preserving rectangles', async (t) => {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'Image');
  t.after(() =>
    saved ? Object.defineProperty(globalThis, 'Image', saved) : delete globalThis.Image,
  );
  Object.defineProperty(globalThis, 'Image', {
    configurable: true,
    value: class {
      set src(path) {
        this.path = path;
        const kind = Object.keys(CRAFT_ASSETS).find((key) => CRAFT_ASSETS[key] === path);
        this.naturalWidth = ASSET_GEOMETRY[kind]?.width ?? 1;
        this.naturalHeight = ASSET_GEOMETRY[kind]?.height ?? 1;
        this.onload();
      }
    },
  });
  const images = await preloadCraftAssets();
  assert.equal(images.length, 4);
  assert.ok(images.every(Boolean));
  const calls = [],
    ctx = new Proxy(
      {},
      {
        get(o, key) {
          return key in o ? o[key] : (...args) => calls.push([key, ...args]);
        },
      },
    );
  drawCraftAsset(ctx, 'hammer', 0, 0, 84, 106);
  const draw = calls.find(([name]) => name === 'drawImage');
  assert.equal(draw.length, 10);
  assert.equal(draw[2], ASSET_GEOMETRY.hammer.trim.x);
  assert.ok(
    Math.abs(draw[8] / draw[9] - ASSET_GEOMETRY.hammer.trim.w / ASSET_GEOMETRY.hammer.trim.h) <
      1e-8,
  );
});
