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
  COLLAPSE_END,
  LOCK_RESTART_DELAY,
  collapseStones,
  collapsePose,
} from '../src/stages/stage03/entranceCollapse.js';
import { strengthScale } from '../src/stages/stage03/egyptPowerPresentation.js';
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
test('the seal collapses the entrance and automatically restarts three seconds after game-over', () => {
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
  assert.equal(s.entrance.failure.impacted, true);
  assert.ok(collapseStones.every((stone) => collapsePose(stone, COLLAPSE_END).landed));
  const remaining = COLLAPSE_END + LOCK_RESTART_DELAY - s.entrance.failure.elapsed;
  tick(s, Math.floor(remaining / dt) - 1);
  assert.ok(s.entrance.failure, 'game-over stays visible for the full three seconds');
  tick(s, 3);
  assert.equal(s.entrance.failure, null);
  assert.equal(s.scene, 'exterior');
  assert.equal(s.powers.granted, false);
  assert.equal(s.session.gems.blue, true);
});

test('collapse stones fall from above and settle at the doorway at 30, 60 and 120 fps', () => {
  for (const fps of [30, 60, 120]) {
    const s = make();
    choose(s, 1);
    solve(s);
    assert.ok(
      collapseStones.some((stone) => {
        const p = collapsePose(stone, 0.5);
        return p.alpha > 0 && !p.landed && p.y < stone.y;
      }),
    );
    for (let i = 0; i < Math.ceil((COLLAPSE_END + LOCK_RESTART_DELAY + 0.1) * fps); i++)
      s.update(1 / fps, [{}, {}]);
    assert.equal(s.entrance.failure, null);
    assert.equal(s.entrance.glyph.phase, 'choose');
    assert.ok(collapseStones.every((stone) => collapsePose(stone, COLLAPSE_END, true).angle === 0));
  }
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
test('strength growth changes presentation without physics', () => {
  const s = make(),
    p = s.players[1],
    size = [p.w, p.h, p.abilities.jumpSpeed];
  s.time = s.energy.grantedAt + 0.9;
  assert.equal(strengthScale(s, 0), 1);
  s.time = s.energy.grantedAt + 4.4;
  assert.ok(strengthScale(s, 1) > 1);
  s.time = s.energy.grantedAt + 8;
  assert.equal(strengthScale(s, 1), 1.12);
  assert.deepEqual([p.w, p.h, p.abilities.jumpSpeed], size);
  assert.match(s.powers.definitions[1].receptionLine, /supersterk/);
  assert.doesNotMatch(s.powers.definitions[1].receptionLine, /steen/);
});
test('the hare is no longer in the speech bubble but hops past once on arrival', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  for (const { receptionLine } of s.powers.definitions)
    assert.ok(!ENTRANCE_SYMBOLS.some(({ glyph }) => receptionLine.includes(glyph)));
  // It waits until the portal of the arrival has closed.
  s.opening = { active: true };
  tick(s, 240);
  assert.equal(s.hare.visible, false);
  s.opening = null;
  let last = -Infinity,
    seen = 0;
  for (let i = 0; i < 12 * 120 && !s.hare.gone; i++) {
    s.update(dt, [{}, {}]);
    if (!s.hare.visible) continue;
    const { x, y } = s.hare.pose;
    assert.ok(x >= last - 1e-6 && y <= 2600);
    if (x > s.camera.x - 600 && x < s.camera.x + 600) seen++;
    last = x;
  }
  assert.equal(s.hare.gone, true);
  assert.ok(last > s.camera.x + 600);
  assert.ok(seen > 3 * 120);
  s.reset();
  assert.equal(s.hare.gone, false);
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
