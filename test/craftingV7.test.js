import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage2 } from '../src/stages/stage02/stage02.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { LAND, QUICKSAND } from '../src/stages/stage02/stage02Layout.js';
import { PLANK_WORLD as W, crossingGeometry } from '../src/stages/stage02/objects/plankConfig.js';
import { MATERIAL_POSES } from '../src/stages/stage02/crafting/craftingConfig.js';
import { CRAFT_UI } from '../src/stages/stage02/crafting/visualConfig.js';
import { drawFrameTitle } from '../src/stages/stage02/crafting/craftingChrome.js';
import { moveBody } from '../src/core/physics/movement.js';
import { craftPlanks } from '../test-support/crafting.js';
import { idle } from '../test-support/stage.js';

const DT = 1 / 120;
const create = () => new Stage2(CHARACTERS.slice(0, 2));
function stand(p, x, surface) {
  Object.assign(p, { x, y: surface.y - p.h, vx: 0, vy: 0, grounded: true });
}
function step(stage, move = 0, frames = 1) {
  for (let i = 0; i < frames; i++) stage.update(DT, [idle(), { ...idle(), move }]);
}
function ready() {
  const stage = create();
  stand(stage.players[1], 350, LAND.low);
  craftPlanks(stage, 0);
  return stage;
}
function walkTo(stage, x, direction = 1) {
  for (let i = 0; i < 400 && (direction > 0 ? stage.players[1].x < x : stage.players[1].x > x); i++)
    step(stage, direction);
}

test('title moves into the board with configurable warm serif typography and grounded materials shrink 18 percent', () => {
  const title = CRAFT_UI.title;
  assert.ok(title.y > -39);
  assert.match(title.fontFamily, /Georgia/);
  const calls = [];
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => calls.push([k, ...a])) });
  drawFrameTitle(ctx);
  assert.match(ctx.font, /700 23px/);
  assert.equal(ctx.letterSpacing, title.letterSpacing);
  assert.deepEqual(calls.find((c) => c[0] === 'fillText').slice(1), [
    'Oversteekplanken',
    title.x,
    title.y,
    title.maxWidth,
  ]);
  for (const [i, p] of MATERIAL_POSES.entries()) {
    assert.ok(Math.abs(p.w / [118, 110][i] - 0.82) < 1e-10);
    const bottom =
      p.y + (Math.abs(Math.sin(p.angle)) * p.w + Math.abs(Math.cos(p.angle)) * p.h) / 2;
    assert.ok(Math.abs(bottom - LAND.lower.y) < 1e-8);
  }
  const stage = create();
  stand(stage.players[0], 620, LAND.lower);
  assert.equal(stage.plank.canDiscover(stage.players[0]), true);
});
test('one continuous inclined surface replaces the bearing and matches the rendered upper edge', () => {
  const stage = ready(),
    g = crossingGeometry(),
    plank = stage.plank;
  assert.equal('support' in plank, false);
  assert.equal(plank.solids.length, 1);
  assert.ok(g.angle < 0 && g.w > QUICKSAND.w);
  for (const localX of [-g.length / 2, 0, g.length / 2]) {
    const pose = plank.pose;
    const x = pose.x + Math.cos(pose.angle) * localX + (Math.sin(pose.angle) * W.thickness) / 2;
    const y = pose.y + Math.sin(pose.angle) * localX - (Math.cos(pose.angle) * W.thickness) / 2;
    assert.ok(Math.abs(plank.surfaceY(x) - y) < 1e-8);
  }
  assert.ok(plank.surfaceY(g.x) > plank.surfaceY(g.x + g.w));
});
test('walking both ways follows the slope with exact foot contact and no quicksand damage', () => {
  const stage = ready(),
    p = stage.players[1];
  let contacts = 0,
    min = Infinity,
    max = -Infinity;
  for (let i = 0; i < 145; i++) {
    step(stage, 1);
    if (stage.plank.onSurface(p)) {
      const top = stage.plank.surfaceY(p.x + p.w / 2);
      assert.ok(Math.abs(p.y + p.h - top) < 1e-7);
      contacts++;
      min = Math.min(min, top);
      max = Math.max(max, top);
    }
  }
  assert.ok(contacts > 80 && max - min > 25);
  // Before the safe-bank countdown expires, return over the same inclined surface.
  for (let i = 0; i < 145; i++) step(stage, -1);
  assert.ok(p.x < QUICKSAND.x && p.grounded);
  assert.equal(stage.health[1].value, 4);
  assert.equal(stage.plank.state, 'unstable');
});
test('warning starts once near 85 percent, ramps in and supports pausing and backtracking indefinitely', () => {
  const stage = ready(),
    p = stage.players[1];
  walkTo(stage, 540);
  assert.equal(stage.plank.warning.started, false);
  walkTo(stage, 558);
  assert.equal(stage.plank.warning.started, true);
  assert.equal(stage.plank.state, 'unstable');
  const age = stage.plank.warning.age;
  step(stage, 0, 500);
  assert.ok(stage.plank.warning.age > age);
  assert.ok(stage.plank.onSurface(p));
  assert.equal(stage.plank.solids.length, 1);
  assert.equal(stage.plank.thanked, false);
  walkTo(stage, 510, -1);
  const after = stage.plank.warning.age;
  walkTo(stage, 558, 1);
  assert.ok(stage.plank.warning.age > after);
  assert.equal(stage.plank.state, 'unstable');
  assert.equal(stage.health[1].value, 4);
});
test('grounded flag and horizontal position alone cannot trigger the final fall', () => {
  const stage = ready();
  walkTo(stage, 628);
  step(stage, 0, 8);
  assert.equal(stage.plank.thanked, true);
  Object.assign(stage.players[0], { x: 628, y: 440, grounded: true });
  assert.equal(stage.plank.everyoneSafe(stage), false);
  Object.assign(stage.players[0], {
    x: 628,
    y: LAND.lower.y - stage.players[0].h,
    grounded: false,
  });
  assert.equal(stage.plank.everyoneSafe(stage), false);
});
test('one attached assembly tilts, falls and sinks behind mud/masonry with no opacity fade or fragments', () => {
  const stage = ready();
  walkTo(stage, 628);
  step(stage, 0, 8);
  for (let i = 0; i < 200 && stage.plank.state !== 'falling'; i++) step(stage);
  assert.equal(stage.plank.state, 'falling');
  const start = { ...stage.plank.pose };
  step(stage, 0, 30);
  assert.ok(stage.plank.pose.angle < start.angle);
  for (let i = 0; i < 200 && stage.plank.state !== 'sinking'; i++) step(stage);
  assert.equal(stage.plank.state, 'sinking');
  const y = stage.plank.pose.y;
  step(stage, 0, 40);
  assert.ok(stage.plank.pose.y > y);
  assert.equal('fragments' in stage.plank, false);
  const calls = [];
  const ctx = new Proxy(
    { globalAlpha: 1 },
    {
      get: (o, k) => (k in o ? o[k] : (...a) => calls.push([k, ...a])),
      set(o, k, v) {
        if (k === 'globalAlpha') calls.push(['alpha', v]);
        o[k] = v;
        return true;
      },
    },
  );
  stage.plank.draw(ctx);
  assert.ok(calls.some((c) => c[0] === 'clip'));
  assert.equal(calls.filter((c) => c[0] === 'rotate').length, 1);
  assert.equal(
    calls.some((c) => c[0] === 'alpha'),
    false,
  );
  step(stage, 0, 300);
  assert.equal(stage.plank.state, 'consumed');
  assert.equal(stage.plank.solids.length, 0);
  assert.equal(stage.plank.canPickUp(stage.players[0]), false);
  assert.equal(stage.crafting.state, 'delivered');
  stage.reset();
  assert.equal(stage.plank.warning.started, false);
  assert.equal(stage.plank.state, 'materials');
});
test('one-way ramp catches a falling body but never turns its bounding box into a horizontal platform', () => {
  const stage = ready(),
    ramp = stage.plank.crossing;
  const body = { x: 480, y: 460, w: 28, h: 56, vx: 0, vy: 100, grounded: false };
  for (let i = 0; i < 100 && !body.grounded; i++) {
    body.vy += 1600 * DT;
    moveBody(body, DT, [ramp]);
  }
  assert.equal(body.grounded, true);
  assert.ok(Math.abs(body.y + body.h - ramp.surfaceY(494)) < 1e-8);
  Object.assign(body, { y: 550, vy: 100, grounded: false });
  moveBody(body, DT, [ramp]);
  assert.equal(body.grounded, false);
  assert.ok(body.y > 550);
});
