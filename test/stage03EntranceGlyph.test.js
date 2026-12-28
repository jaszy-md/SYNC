import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage3 } from '../src/stages/stage03/stage03.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { GLYPH, glyphSolution, adjacent } from '../src/stages/stage03/entranceGlyph.js';
import { ENTRANCE as E } from '../src/stages/stage03/foundationLayout.js';
const dt = 1 / 120;
const make = () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.energy.state = 'done';
  s.energy.grant(s);
  s.players.forEach((p, id) =>
    Object.assign(p, {
      x: id ? E.lever.x : GLYPH.interaction.x + 5,
      y: 2600 - p.h,
      grounded: true,
    }),
  );
  return s;
};
const tick = (s, n, actions = () => [{}, {}]) => {
  for (let i = 0; i < n; i++) s.update(dt, actions(i));
};
const open = (s) => {
  s.update(dt, [{ interact: true }, { interact: true }]);
  s.entrance.glyph.select(2);
  tick(s, Math.ceil(GLYPH.revealDuration / dt) + 1, (i) => [{}, { interact: i % 24 === 0 }]);
};
test('the nine-cell relief is solvable in six legal moves and rejects non-adjacent stones', () => {
  const solution = glyphSolution(GLYPH.initial);
  assert.equal(solution.length, 6);
  const s = make();
  open(s);
  const g = s.entrance.glyph;
  assert.equal(g.visible, true);
  assert.equal(g.move(0), false);
  assert.deepEqual(g.tiles, GLYPH.initial);
  const tiles = [...GLYPH.initial];
  for (const cell of solution) {
    const blank = tiles.indexOf(8);
    assert.ok(adjacent(cell, blank));
    [tiles[cell], tiles[blank]] = [tiles[blank], tiles[cell]];
  }
  assert.deepEqual(tiles, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
});
test('knowledge, correct locations and separate repeated helper presses are all necessary', () => {
  const s = make(),
    g = s.entrance.glyph;
  tick(s, 240, () => [{ interact: true }, { interactHeld: true }]);
  assert.equal(g.visible, true);
  assert.equal(g.phase, 'choose');
  assert.equal(g.move(7), false);
  assert.equal(g.charge, 0);
  open(s);
  assert.equal(g.visible, true);
  const charged = g.charge;
  tick(s, 20, () => [{}, { interactHeld: true }]);
  assert.ok(g.charge < charged);
  tick(s, 360);
  assert.equal(g.visible, false);
  assert.equal(g.charge, 0);
  s.players[1].x = 500;
  open(s);
  assert.equal(g.visible, false);
  s.players[1].x = E.lever.x;
  s.powers.granted = false;
  open(s);
  assert.equal(g.visible, false);
  s.energy.grant(s);
  s.players[0].x = 500;
  open(s);
  assert.equal(g.visible, false);
  s.players[0].x = GLYPH.interaction.x;
  s.powers.definitions = [{ id: 'other' }, s.powers.definitions[1]];
  open(s);
  assert.equal(g.visible, false);
});
test('reader input cannot pump and helper input cannot move tiles; closing preserves progress', () => {
  const s = make();
  open(s);
  const g = s.entrance.glyph;
  const before = [...g.tiles],
    cell = glyphSolution(g.tiles)[0];
  g.cursor = cell;
  s.update(dt, [{}, { crafting: { primary: true, x: 1 } }]);
  assert.deepEqual(g.tiles, before);
  s.update(dt, [{ crafting: { primary: true } }, {}]);
  assert.notDeepEqual(g.tiles, before);
  const changed = [...g.tiles];
  tick(s, 360);
  assert.equal(g.visible, false);
  assert.deepEqual(g.tiles, changed);
  open(s);
  assert.equal(g.visible, true);
  assert.deepEqual(g.tiles, changed);
  const x = s.players[1].x;
  s.update(dt, [{}, { move: -1 }]);
  assert.ok(s.players[1].x < x, 'partner keeps moving while reader puzzles');
});
test('pointer mapping uses the camera and local wall board, not the large crafting modal', () => {
  const s = make();
  open(s);
  const g = s.entrance.glyph,
    cell = glyphSolution(g.tiles)[0];
  const point = {
    x: GLYPH.board.x + ((cell % 3) + 0.5) * GLYPH.board.cell,
    y: GLYPH.board.y + (Math.floor(cell / 3) + 0.5) * GLYPH.board.cell,
  };
  const c = s.presentationFrame().camera;
  const canvas = {
    width: 1200,
    height: 660,
    getBoundingClientRect: () => ({ left: 30, top: 50, width: 600, height: 330 }),
  };
  const world = g.pointerPoint(canvas, {
    clientX: 30 + (point.x + 600 - c.x) / 2,
    clientY: 50 + (point.y + 330 - c.y) / 2,
  });
  assert.ok(Math.abs(world.x - point.x) < 0.001);
  assert.ok(Math.abs(world.y - point.y) < 0.001);
  const before = [...g.tiles];
  g.pointerDown(world);
  s.update(dt, [{}, {}]);
  assert.notDeepEqual(g.tiles, before);
});
test('restoring the relief closes it, lights the seal and unlocks only the strong players wheel', () => {
  const s = make();
  open(s);
  const g = s.entrance.glyph;
  for (const cell of glyphSolution(g.tiles)) {
    g.cursor = cell;
    s.update(dt, [{ crafting: { primary: true } }, { interact: true }]);
    tick(s, 24, (i) => [{}, { interact: i % 12 === 0 }]);
  }
  assert.equal(g.solved, true);
  assert.equal(g.visible, false);
  assert.equal(s.entrance.progress, 0);
  s.players[0].x = E.wheel.x;
  tick(s, 120, () => [{ interactHeld: true }, {}]);
  assert.equal(s.entrance.progress, 0);
  s.players[1].x = E.wheel.x;
  s.players[0].x = 700;
  tick(s, 480, () => [{}, { interactHeld: true }]);
  assert.equal(s.entrance.done, true);
  assert.deepEqual(s.taskTimes, {}, 'Anubis remains the unchanged numbered Task 1');
  s.session.gems.green = true;
  s.reset();
  assert.equal(s.entrance.glyph.solved, false);
  assert.equal(s.session.gems.green, true);
});
test('autoplay resumes a partly moved relief and stopping it releases the reader', () => {
  const s = make();
  open(s);
  const g = s.entrance.glyph;
  g.move(glyphSolution(g.tiles)[0]);
  tick(s, 24, () => [{}, { interact: true }]);
  const saved = [...g.tiles];
  s.startAutoplay();
  s.stopAutoplay();
  assert.equal(g.visible, false);
  assert.deepEqual(g.tiles, saved);
  const beforeMove = s.players[0].x;
  s.update(dt, [{ move: -1 }, {}]);
  assert.ok(s.players[0].x < beforeMove);
  s.startAutoplay();
  for (let i = 0; i < 120 * 90 && s.autoplay.active; i++) s.update(dt, []);
  assert.equal(g.solved, true);
  assert.equal(s.entrance.done, true);
  assert.equal(s.scales.done, true);
});
