import { hammerActionPoint } from '../src/stages/stage02/crafting/hammerInteraction.js';
import assert from 'node:assert/strict';
import { idle } from './stage.js';
import { LAND } from '../src/stages/stage02/stage02Layout.js';
import { HAMMER_HOME } from '../src/stages/stage02/crafting/craftingConfig.js';

export function placeCraftPart(craft, part, point = part.target) {
  craft.pointerDown({ x: part.x, y: part.y });
  craft.pointerUp();
  craft.pointerMove(point);
  craft.pointerDown(point);
  craft.pointerUp();
}

export function settleHammer(craft) {
  for (let frame = 0; frame < 300 && (craft.hammer.transition || craft.hammer.strike); frame++)
    craft.update(1 / 120);
  assert.equal(Boolean(craft.hammer.transition || craft.hammer.strike), false);
}
export function solveCraft(craft) {
  for (const phase of ['planks', 'connectors', 'nails']) {
    assert.equal(craft.state, phase);
    for (const part of craft.parts.filter((p) => p.phase === phase)) placeCraftPart(craft, part);
  }
  assert.equal(craft.state, 'hammer');
  craft.pointerDown({ x: HAMMER_HOME.x, y: HAMMER_HOME.y + 30 });
  settleHammer(craft);
  for (let i = 0; i < 4; i++) {
    for (let hit = 0; hit < 3; hit++) {
      craft.pointerDown(hammerActionPoint(craft.hammer));
      settleHammer(craft);
    }
  }
  assert.equal(craft.state, 'complete');
}

export function craftPlanks(stage, id) {
  const player = stage.players[id];
  Object.assign(player, { x: 620, y: LAND.lower.y - player.h, vx: 0, vy: 0, grounded: true });
  stage.update(
    1 / 120,
    [0, 1].map((i) => (i === id ? { ...idle(), interact: true } : idle())),
  );
  assert.equal(stage.crafting.state, 'intro');
  for (let frame = 0; frame < 210; frame++) stage.update(1 / 120, [idle(), idle()]);
  solveCraft(stage.crafting);
  for (let frame = 0; frame < 600 && (stage.plank.state !== 'placed' || stage.plank.auto); frame++)
    stage.update(1 / 120, [idle(), idle()]);
  assert.equal(stage.plank.state, 'placed');
}
