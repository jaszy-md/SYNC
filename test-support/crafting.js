import assert from 'node:assert/strict';
import { idle } from './stage.js';
import { LAND } from '../src/stages/stage02/stage02Layout.js';
import { HAMMER_HOME, nailHead } from '../src/stages/stage02/crafting/craftingConfig.js';

export function placeCraftPart(craft, part, point = part.target) {
  craft.pointerDown({ x: part.x, y: part.y });
  craft.pointerMove(point, 100);
  craft.pointerUp();
}

export function solveCraft(craft) {
  for (const phase of ['planks', 'connectors', 'nails']) {
    assert.equal(craft.state, phase);
    for (const part of craft.parts.filter((p) => p.phase === phase)) placeCraftPart(craft, part);
  }
  assert.equal(craft.state, 'hammer');
  craft.pointerDown({ x: HAMMER_HOME.x, y: HAMMER_HOME.y + 30 });
  let timestamp = 1000;
  for (const nail of craft.nails) {
    for (let hit = 0; hit < 3; hit++) {
      const y = nailHead(nail);
      craft.pointerMove({ x: nail.target.x, y: y - 45 }, (timestamp += 40));
      craft.pointerMove({ x: nail.target.x, y: y + 6 }, (timestamp += 60));
    }
  }
  assert.equal(craft.state, 'complete');
}

export function craftBridge(stage, id) {
  const player = stage.players[id];
  Object.assign(player, { x: 620, y: LAND.lower.y - player.h, vx: 0, vy: 0, grounded: true });
  stage.update(
    1 / 120,
    [0, 1].map((i) => (i === id ? { ...idle(), interact: true } : idle())),
  );
  assert.equal(stage.crafting.state, 'intro');
  for (let frame = 0; frame < 210; frame++) stage.update(1 / 120, [idle(), idle()]);
  solveCraft(stage.crafting);
  for (let frame = 0; frame < 180; frame++) stage.update(1 / 120, [idle(), idle()]);
  assert.equal(stage.plank.carrier, id);
}
