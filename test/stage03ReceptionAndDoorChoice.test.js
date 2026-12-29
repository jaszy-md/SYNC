import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage3 } from '../src/stages/stage03/stage03.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { EGYPT_RECEPTION_END } from '../src/stages/stage03/egyptEnergy.js';
import {
  characterSpeechAnchor,
  strengthScale,
} from '../src/stages/stage03/egyptPowerPresentation.js';
import { GLYPH, choiceConfirmRect, doorSymbolPoint } from '../src/stages/stage03/entranceGlyph.js';
import { entranceHint } from '../src/stages/stage03/entranceHints.js';
import { stage3Hints } from '../src/stages/stage03/stage03Hints.js';
import { ENTRANCE as E } from '../src/stages/stage03/foundationLayout.js';
const dt = 1 / 120;
const tick = (s, n, a = () => [{}, {}]) => {
  for (let i = 0; i < n; i++) s.update(dt, a(i));
};
const atDoor = () => {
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
  s.update(dt, [{}, {}]);
  return s;
};
test('both powers arrive together while the players keep walking and jumping freely', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.players.forEach((p, id) =>
    Object.assign(p, { x: 300 + id * 65, y: 2600 - p.h, grounded: true }),
  );
  s.update(dt, [{}, {}]);
  assert.equal(s.energy.state, 'channel');
  const from = s.players.map((p) => p.x);
  let jumped = false;
  tick(s, 180, (i) => {
    jumped ||= s.players[0].y < 2600 - s.players[0].h - 20;
    return [{ move: 1, jump: i === 20 }, { move: -1 }];
  });
  assert.ok(s.players[0].x > from[0] + 200);
  assert.ok(s.players[1].x < from[1] - 200);
  assert.equal(jumped, true);
  assert.equal(s.powers.granted, false);
  tick(s, 65);
  assert.ok(
    s.players.every((p) => p.egyptPower),
    'walking away never misses the power',
  );
  assert.equal(s.energy.receptionActive, true);
  assert.equal(s.talk, null);
  const x = s.players[1].x;
  tick(s, 60, () => [{}, { move: 1 }]);
  assert.ok(s.players[1].x > x + 50);
  while (s.energy.elapsed < EGYPT_RECEPTION_END) s.update(dt, [{}, {}]);
  assert.equal(s.energy.receptionActive, false);
  assert.ok(s.health.every((h) => h.value === h.max));
});
test('door tips only show usable keys and turn into a waiting sign until the partner pumps', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  const g = s.entrance.glyph,
    [reader, helper] = s.players;
  const stand = (p, x) => Object.assign(p, { x, y: 2600 - p.h, vx: 0, vy: 0, grounded: true });
  stand(reader, GLYPH.interaction.x + 5);
  stand(helper, E.lever.x);
  assert.equal(entranceHint(s, 0), null, 'nothing to do before the powers arrive');
  s.energy.state = 'done';
  s.energy.grant(s);
  assert.deepEqual(entranceHint(s, 0), { object: GLYPH.interaction });
  assert.deepEqual(entranceHint(s, 1), { object: E.lever });
  stand(helper, GLYPH.interaction.x + 5);
  assert.equal(entranceHint(s, 1), null, 'at the door the helper has nothing to press');
  stand(helper, 500);
  // Choosing works without anyone at the lever.
  s.update(dt, [{ interact: true }, {}]);
  assert.equal(g.phase, 'choose');
  assert.equal(g.visible, true);
  assert.equal(g.charge, 0);
  g.choiceCursor = 2;
  s.update(dt, [{ crafting: { primary: true } }, {}]);
  assert.equal(g.selected, 2);
  assert.equal(entranceHint(s, 0).state, 'waiting');
  tick(s, 240);
  assert.equal(g.approaching, false);
  assert.equal(g.visible, false);
  assert.equal(entranceHint(s, 0).state, 'waiting');
  // Back at the door the choice can still change without the lever.
  stand(reader, GLYPH.interaction.x + 5);
  assert.deepEqual(entranceHint(s, 0), { object: GLYPH.interaction });
  s.update(dt, [{ interact: true }, {}]);
  assert.equal(g.phase, 'choose');
  s.update(dt, [{ crafting: { primary: true } }, {}]);
  tick(s, 240);
  // The lever activates the waiting choice without another press of the reader.
  stand(helper, E.lever.x);
  s.update(dt, [{}, { interact: true }]);
  assert.equal(g.visible, true);
  assert.equal(g.powered, true);
  assert.equal(entranceHint(s, 0), null);
});
test('speech anchors follow the visible sprite head including strength growth and preserve the foot position', () => {
  const s = atDoor(),
    p = s.players[1];
  s.time = s.energy.grantedAt;
  const before = characterSpeechAnchor(s, p);
  s.time += 0.7;
  const after = characterSpeechAnchor(s, p);
  assert.ok(strengthScale(s, 1) > 1);
  assert.ok(after.y < before.y);
  assert.equal(after.y + after.h, p.y + p.h);
  assert.ok(after.y < p.y);
  const reader = characterSpeechAnchor(s, s.players[0]);
  assert.ok(reader.y < s.players[0].y);
});
test('mouse first highlights a sign on the door and only its separate KIES confirmation determines the puzzle', () => {
  const s = atDoor(),
    g = s.entrance.glyph;
  assert.equal(g.visible, false);
  assert.equal(s.worldInteraction, g);
  g.pointerDown(doorSymbolPoint(2));
  s.update(dt, [{}, {}]);
  assert.equal(g.visible, true);
  assert.equal(g.phase, 'choose');
  assert.equal(g.choiceCursor, 2);
  assert.equal(g.selected, 0);
  const before = [...g.tiles];
  g.pointerDown({ x: GLYPH.frame.x + 39, y: GLYPH.frame.y + 30 });
  s.update(dt, [{}, {}]);
  assert.equal(g.phase, 'choose');
  assert.deepEqual(g.tiles, before);
  const r = choiceConfirmRect(2);
  g.pointerDown({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  s.update(dt, [{}, {}]);
  assert.equal(g.selected, 2);
  assert.equal(g.phase, 'slide');
  assert.equal(g.move(7), false, 'choosing is free, sliding still needs pumping');
  assert.equal(g.visible, false);
  const start = s.players[0].x;
  for (let i = 0; i < 180; i++) {
    const before = s.players[0].x;
    s.update(dt, [{}, { interact: i % 24 === 0 }]);
    assert.ok(Math.abs(s.players[0].x - before) <= 3, 'approach uses ordinary movement');
  }
  assert.ok(s.players[0].x > start + 100);
  assert.equal(g.approaching, false);
  assert.equal(g.visible, true);
  assert.ok(g.charge > 0);
  g.pointerDown({ x: GLYPH.frame.x + 39, y: GLYPH.frame.y + 30 });
  s.update(dt, [{}, {}]);
  assert.equal(g.selected, 2, 'panel header cannot choose another puzzle');
});
test('keyboard and controller-style directions select on the door without moving the reader', () => {
  const s = atDoor(),
    g = s.entrance.glyph;
  s.update(dt, [{ interact: true }, {}]);
  const x = s.players[0].x;
  tick(s, 26, () => [{ move: 1, crafting: { y: 1 } }, {}]);
  assert.equal(s.players[0].x, x);
  assert.ok(g.choiceCursor > 0);
  g.choiceCursor = 2;
  s.update(dt, [{ crafting: { primary: true } }, { interact: true }]);
  assert.equal(g.selected, 2);
  assert.equal(g.phase, 'slide');
});

test('the reader can resume and move puzzle blocks beside the wall panel while the helper pumps', () => {
  const s = atDoor(),
    g = s.entrance.glyph;
  s.update(dt, [{ interact: true }, { interact: true }]);
  g.select(2);
  tick(s, 150, (i) => [{}, { interact: i % 24 === 0 }]);
  g.close();
  s.players[0].x = GLYPH.frame.x + 15;
  s.update(dt, [{}, { interact: true }]);
  assert.equal(g.near(s), true, 'confirmed puzzle must accept the reader at the wall panel');
  const cell = 7,
    point = {
      x: GLYPH.board.x + ((cell % 3) + 0.5) * GLYPH.board.cell,
      y: GLYPH.board.y + (Math.floor(cell / 3) + 0.5) * GLYPH.board.cell,
    };
  g.pointerDown(point);
  s.update(dt, [{}, {}]);
  assert.equal(g.visible, true);
  assert.equal(g.tiles.indexOf(8), 7);
  tick(s, 26, (i) => [{}, { interact: i % 12 === 0 }]);
  g.close();
  tick(s, 360);
  assert.equal(g.visible, false);
  assert.equal(g.tiles.indexOf(8), 7);
  s.update(dt, [{ interact: true }, { interact: true }]);
  g.cursor = 6;
  s.update(dt, [{ crafting: { primary: true } }, {}]);
  assert.equal(g.tiles.indexOf(8), 6);
});

test('reader moves freely, only operates beside the panel, and pump pressure alone powers its appearance', () => {
  const s = atDoor(),
    g = s.entrance.glyph;
  s.update(dt, [{ interact: true }, { interact: true }]);
  g.select(2);
  tick(s, 180, (i) => [{}, { interact: i % 24 === 0 }]);
  assert.equal(g.visible, true);
  const start = s.players[0].x;
  tick(s, 120, (i) => [{ move: -1 }, { interact: i % 24 === 0 }]);
  assert.ok(s.players[0].x < start - 100);
  assert.equal(g.visible, false);
  assert.equal(g.powered, true, 'walking away does not make the wall look unpowered');
  assert.equal(g.move(7), false, 'reader cannot slide remotely');
  const saved = [...g.tiles];
  for (let i = 0; i < 180 && s.players[0].x < start; i++)
    s.update(dt, [{ move: 1 }, { interact: i % 24 === 0 }]);
  s.update(dt, [{}, { interact: true }]);
  assert.equal(g.visible, true, 'walking back activates input without another interaction');
  g.cursor = 7;
  s.update(dt, [{ crafting: { primary: true } }, {}]);
  assert.notDeepEqual(g.tiles, saved);
  tick(s, 360);
  assert.equal(g.powered, false, 'lost pressure restores rough stone appearance');
  assert.equal(g.move(6), false);
  const pausedX = s.players[0].x,
    pausedTiles = [...g.tiles];
  tick(s, 10, () => [{ move: 1 }, {}]);
  assert.ok(s.players[0].x > pausedX, 'reader stays free while panel is inactive');
  s.update(dt, [{}, { interact: true }]);
  assert.equal(g.powered, true);
  assert.equal(g.visible, true);
  assert.deepEqual(g.tiles, pausedTiles);
});

test('a door for both players shows a waiting sign until the partner stands there too', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.entrance.done = true;
  const stand = (p, x) => Object.assign(p, { x, y: 2600 - p.h, grounded: true });
  stand(s.players[0], E.gate.x + 10);
  stand(s.players[1], 500);
  const alone = stage3Hints(s, s.players, []);
  assert.deepEqual(
    alone.map(({ player, object, state, waitFor }) => [player.id, object, state, waitFor]),
    [[0, E.gate, 'waiting', 'partner']],
  );
  stand(s.players[1], E.gate.x + 50);
  const hints = stage3Hints(s, s.players, []);
  assert.deepEqual(
    hints.map(({ player, object, state }) => [player.id, object, state]),
    [
      [0, E.gate, undefined],
      [1, E.gate, undefined],
    ],
  );
  assert.equal(s.coversTips, false);
  s.tomb.pots.open = true;
  assert.equal(s.coversTips, true);
});
