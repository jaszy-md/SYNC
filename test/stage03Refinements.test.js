import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage3 } from '../src/stages/stage03/stage03.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { GLYPH } from '../src/stages/stage03/entranceGlyph.js';
import { leverNeedsHelp } from '../src/stages/stage03/entranceLeverView.js';
import { SnakeAmbush, SNAKE_ATTACK_TIME } from '../src/stages/stage03/entranceSnakes.js';
import { ENTRANCE as E, WORLD } from '../src/stages/stage03/foundationLayout.js';
const make = (options) => new Stage3(CHARACTERS.slice(0, 2), undefined, undefined, options);
test('the ornate lever cues the helper only when the reader needs support at the door or wall panel', () => {
  const s = make();
  s.energy.state = 'done';
  s.energy.grant(s);
  s.players[0].x = GLYPH.interaction.x + 5;
  s.players[0].y = 2600 - s.players[0].h;
  s.players[0].grounded = true;
  assert.equal(leverNeedsHelp(s), true);
  s.entrance.glyph.charge = 0.9;
  assert.equal(leverNeedsHelp(s), false);
  s.entrance.glyph.charge = 0;
  s.players[0].x = GLYPH.frame.x + 15;
  assert.equal(leverNeedsHelp(s), true);
  s.players[0].x = 200;
  assert.equal(leverNeedsHelp(s), false);
  s.players[0].x = GLYPH.interaction.x;
  s.entrance.glyph.solved = true;
  assert.equal(leverNeedsHelp(s), false);
});
test('snakes emerge from the bottom door blocks, attack once and retreat into those openings', () => {
  const s = make();
  s.players.forEach((p, id) =>
    Object.assign(p, { x: 800 + id * 170, y: 2600 - p.h, grounded: true }),
  );
  const snakes = new SnakeAmbush(s);
  assert.equal(snakes.exits.length, 3);
  for (const exit of snakes.exits) {
    assert.ok(exit.x > E.gate.x && exit.x < E.gate.x + E.gate.w);
    assert.equal(exit.y, WORLD.ground - 6);
  }
  assert.equal(snakes.pose(0).visible, false);
  snakes.update(0.7, s);
  assert.equal(snakes.pose(0).visible, true);
  assert.equal(snakes.attacked, false);
  snakes.update(0.9, s);
  assert.ok(snakes.pose(0).y < 2590);
  assert.notEqual(snakes.pose(0).x, snakes.pose(1).x);
  snakes.update(SNAKE_ATTACK_TIME - snakes.age + 0.01, s);
  assert.equal(snakes.attacked, true);
  assert.deepEqual(
    s.health.map((h) => h.value),
    [3, 3],
  );
  assert.ok(s.respawns.every((r) => r?.active));
  snakes.update(0.8, s);
  assert.deepEqual(
    s.health.map((h) => h.value),
    [3, 3],
  );
  snakes.update(1, s);
  assert.ok([0, 1, 2, 3].every((i) => !snakes.pose(i).visible));
});
