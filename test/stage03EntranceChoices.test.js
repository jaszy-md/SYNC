import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage3 } from '../src/stages/stage03/stage03.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import {
  GLYPH,
  glyphSolution,
  choiceConfirmRect,
  doorSymbolPoint,
} from '../src/stages/stage03/entranceGlyph.js';
import { ENTRANCE as E } from '../src/stages/stage03/foundationLayout.js';
import { ENTRANCE_SYMBOLS } from '../src/stages/stage03/entranceSymbols.js';
import {
  readerHint,
  strengthScale,
  powerDialogue,
} from '../src/stages/stage03/egyptPowerPresentation.js';
const dt = 1 / 120;
const tick = (s, n, a = () => [{}, {}]) => {
  for (let i = 0; i < n; i++) s.update(dt, a(i));
};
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
  s.update(dt, [{ interact: true }, { interact: true }]);
  return s;
};
const choose = (s, index) => {
  const g = s.entrance.glyph;
  s.players[0].x = GLYPH.interaction.x + 5;
  g.pointerDown(doorSymbolPoint(index));
  s.update(dt, [{}, { interact: true }]);
  const r = choiceConfirmRect(index);
  g.pointerDown({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  s.update(dt, [{}, { interact: true }]);
};
const solve = (s) => {
  const g = s.entrance.glyph;
  tick(s, Math.ceil(GLYPH.revealDuration / dt) + 1, (i) => [{}, { interact: i % 24 === 0 }]);
  for (const cell of glyphSolution(g.tiles)) {
    g.cursor = cell;
    s.update(dt, [{ crafting: { primary: true } }, { interact: true }]);
    tick(s, 24, (i) => [{}, { interact: i % 12 === 0 }]);
  }
};
test('all three supplied signs have independent legal puzzles and only the hare unlocks the gate', () => {
  for (let choice = 0; choice < 3; choice++) {
    const s = make(),
      g = s.entrance.glyph;
    assert.equal(g.phase, 'choose');
    assert.equal(g.move(7), false);
    choose(s, choice);
    assert.equal(g.selected, choice);
    assert.equal(g.phase, 'slide');
    solve(s);
    assert.equal(g.result, ENTRANCE_SYMBOLS[choice].id);
    assert.equal(g.solved, choice === 2);
    assert.equal(g.visible, false);
    assert.equal(s.entrance.progress, 0);
    assert.equal(s.entrance.failure?.kind, choice === 2 ? undefined : ENTRANCE_SYMBOLS[choice].id);
  }
});
test('the seal closes the pyramid, freezes controls, shows game-over and restarts only after interaction', () => {
  const s = make();
  s.session.gems.blue = true;
  choose(s, 1);
  solve(s);
  const before = s.players.map((p) => [p.x, p.y]);
  tick(s, 300, () => [{ move: 1 }, { move: -1 }]);
  assert.deepEqual(
    s.players.map((p) => [p.x, p.y]),
    before,
  );
  assert.equal(s.entrance.failure.kind, 'lock');
  assert.equal(s.entrance.done, false);
  assert.equal(s.entrance.progress, 0);
  assert.deepEqual(
    s.health.map((h) => h.value),
    [4, 4],
  );
  s.update(dt, [{ interact: true }, {}]);
  assert.equal(s.entrance.failure, null);
  assert.equal(s.scene, 'exterior');
  assert.equal(s.powers.granted, false);
  assert.equal(s.session.gems.blue, true);
});
test('danger releases snakes from the door and the attack kills both characters once before respawning', () => {
  const s = make();
  choose(s, 0);
  solve(s);
  const failure = s.entrance.failure;
  assert.ok(failure.snakes);
  assert.equal(failure.block, undefined);
  assert.equal(failure.snakes.attacked, false);
  tick(s, 120);
  assert.ok(failure.snakes.pose(0).visible);
  assert.equal(failure.snakes.attacked, false);
  tick(s, 120);
  assert.equal(failure.snakes.attacked, true);
  assert.deepEqual(
    s.health.map((h) => h.value),
    [3, 3],
  );
  tick(s, 720);
  assert.deepEqual(
    s.health.map((h) => h.value),
    [3, 3],
  );
  assert.equal(s.entrance.failure, null);
  assert.equal(s.entrance.glyph.solved, false);
  assert.equal(s.entrance.glyph.phase, 'choose');
  assert.ok(s.inside.every((v) => !v));
  assert.equal(s.scene, 'exterior');
});

test('switching signs retains each partial arrangement and is available through the normal back action', () => {
  const s = make(),
    g = s.entrance.glyph;
  choose(s, 0);
  tick(s, Math.ceil(GLYPH.revealDuration / dt) + 1, (i) => [{}, { interact: i % 24 === 0 }]);
  g.cursor = glyphSolution(g.tiles)[0];
  s.update(dt, [{ crafting: { primary: true } }, { interact: true }]);
  tick(s, 24, (i) => [{}, { interact: i % 12 === 0 }]);
  const saved = [...g.tiles];
  s.update(dt, [{ crafting: { cancel: true } }, { interact: true }]);
  assert.equal(g.phase, 'choose');
  choose(s, 2);
  assert.deepEqual(g.tiles, GLYPH.initial);
  choose(s, 0);
  assert.deepEqual(g.tiles, saved);
});
test('wrong roles receive explicit readable feedback without operating machinery or opening the reader panel', () => {
  const s = make();
  s.entrance.glyph.close();
  s.players[0].x = E.lever.x;
  s.update(dt, [{ interact: true }, {}]);
  assert.match(s.talk.text, /te zwaar/);
  assert.equal(s.talk.id, 0);
  s.players[1].x = GLYPH.interaction.x;
  s.update(dt, [{}, { interact: true }]);
  assert.match(s.talk.text, /niet lezen/);
  assert.equal(s.talk.id, 1);
  assert.equal(s.entrance.glyph.visible, false);
  s.players[0].x = E.wheel.x;
  s.update(dt, [{ interact: true, interactHeld: true }, {}]);
  assert.equal(s.entrance.progress, 0);
  assert.match(s.talk.text, /te zwaar/);
});
test('the reception hint dwells on the hare and strength growth changes presentation without physics', () => {
  const counts = new Map(ENTRANCE_SYMBOLS.map((s) => [s.glyph, 0]));
  for (let i = 0; i < 160; i++) {
    const symbol = readerHint(i / 100);
    counts.set(symbol, counts.get(symbol) + 1);
  }
  assert.ok(counts.get('𓃹') > counts.get('𓆗') * 2);
  assert.ok(counts.get('𓃹') > counts.get('𓋩') * 2);
  const s = make(),
    p = s.players[1],
    size = [p.w, p.h, p.abilities.jumpSpeed];
  s.time = s.energy.grantedAt + 0.9;
  s.talk = { id: 0, text: s.powers.definitions[0].receptionLine };
  assert.match(powerDialogue(s), /𓃹/);
  assert.equal(strengthScale(s, 0), 1);
  s.time = s.energy.grantedAt + 4.4;
  assert.ok(strengthScale(s, 1) > 1);
  s.time = s.energy.grantedAt + 8;
  assert.equal(strengthScale(s, 1), 1.12);
  assert.deepEqual([p.w, p.h, p.abilities.jumpSpeed], size);
  assert.match(s.powers.definitions[1].receptionLine, /supersterk/);
  assert.doesNotMatch(s.powers.definitions[1].receptionLine, /steen/);
});
test('the exterior moves right while the approved interior door remains fixed and both directions still work', () => {
  const s = make();
  assert.ok(E.gate.x > 760);
  assert.equal(E.innerGate.x, 760);
  assert.ok(GLYPH.frame.x > E.gate.x + E.gate.w);
  choose(s, 2);
  solve(s);
  s.players[1].x = E.wheel.x;
  tick(s, 480, () => [{}, { interactHeld: true }]);
  s.players.forEach((p, id) =>
    Object.assign(p, { x: E.gate.x + 7 + id * 44, y: 2600 - p.h, grounded: true }),
  );
  s.update(dt, [{ interact: true }, {}]);
  assert.ok(s.doorTransition);
  tick(s, 240);
  assert.equal(s.scene, 'interior');
  assert.ok(s.players.every((p) => p.x < 900));
  s.players.forEach((p, id) =>
    Object.assign(p, { x: E.innerGate.x + 5 + id * 36, y: 2600 - p.h, grounded: true }),
  );
  s.update(dt, [{ interact: true }, {}]);
  tick(s, 240);
  assert.equal(s.scene, 'exterior');
  assert.ok(s.players.every((p) => p.x > E.gate.x));
});

test('the composite stone cover breaks away before any puzzle movement is accepted', () => {
  const s = make(),
    g = s.entrance.glyph;
  choose(s, 2);
  assert.equal(g.revealed, false);
  assert.equal(g.move(7), false);
  tick(s, 60, (i) => [{}, { interact: i % 24 === 0 }]);
  assert.ok(g.revealAge > 0 && g.revealAge < GLYPH.revealDuration);
  assert.deepEqual(g.tiles, GLYPH.initial);
  tick(s, 90, (i) => [{}, { interact: i % 24 === 0 }]);
  assert.equal(g.revealed, true);
  assert.equal(g.move(7), true);
});

test('the wheel shows no interaction hint until the hare unlocks it and explains the lock on an early attempt', () => {
  const s = make(),
    g = s.entrance.glyph;
  g.close();
  assert.ok(!s.interactionTargets(1).includes(E.wheel));
  s.players[1].x = E.wheel.x;
  s.update(dt, [{}, { interact: true, interactHeld: true }]);
  assert.equal(s.entrance.progress, 0);
  assert.match(s.talk.text, /op slot/);
  assert.equal(s.talk.id, 1);
  s.players[1].x = E.lever.x;
  s.update(dt, [{ interact: true }, { interact: true }]);
  choose(s, 2);
  solve(s);
  assert.equal(g.solved, true);
  assert.ok(s.interactionTargets(1).includes(E.wheel));
});
