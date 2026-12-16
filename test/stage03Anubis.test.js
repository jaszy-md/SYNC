import test from 'node:test';
import assert from 'node:assert/strict';
import { AnubisBalance } from '../src/stages/stage03/anubisBalance.js';
import { SCALE_ITEMS, balancedSelections } from '../src/stages/stage03/anubisConfig.js';
import { Stage3 } from '../src/stages/stage03/stage03.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
const tick = (model, n = 600) => {
  for (let i = 0; i < n; i++) model.update(1 / 120);
};
const put = (m, id, i) => {
  assert.equal(m.pick(id, i), true);
  assert.equal(m.place(id, true), true);
};
test('empty or one-sided scales never solve and each player only changes their own items', () => {
  const m = new AnubisBalance();
  tick(m);
  assert.equal(m.state, 'playing');
  put(m, 0, 0);
  assert.deepEqual(m.weights, [1, 0]);
  tick(m);
  assert.equal(m.state, 'playing');
  assert.equal(m.pick(1, 99), false);
  assert.equal(m.items[0][0].placed, true);
});
test('different multi-item combinations balance without matching single objects', () => {
  assert.ok(SCALE_ITEMS[0].every((a) => SCALE_ITEMS[1].every((b) => a.weight !== b.weight)));
  for (const [left, right] of [
    [[0, 2], [3]],
    [[1, 2], [1]],
    [[0, 1, 4], [3]],
  ]) {
    const m = new AnubisBalance();
    left.forEach((i) => put(m, 0, i));
    right.forEach((i) => put(m, 1, i));
    assert.equal(m.weights[0], m.weights[1]);
    tick(m);
    assert.equal(m.state, 'sync');
  }
  assert.ok(balancedSelections());
});
test('removal, cancellation and stable-positive-weight timing work independently', () => {
  const m = new AnubisBalance();
  put(m, 0, 0);
  put(m, 0, 2);
  put(m, 1, 3);
  m.pick(0, 0);
  assert.deepEqual(m.weights, [7, 8]);
  m.cancel(0);
  assert.deepEqual(m.weights, [8, 8]);
  tick(m, 20);
  assert.equal(m.state, 'playing');
  tick(m);
  assert.equal(m.state, 'sync');
  assert.equal(m.pick(1, 0), false);
  assert.throws(() => new AnubisBalance([[{ weight: 0 }], []]));
});
test('both grounded players must approach Anubis; completion is once-only and raises the real gate', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.devSkip('lower');
  Object.assign(s.players[0], { x: 1300 });
  s.update(1 / 120, [{ interact: true }, {}]);
  assert.equal(s.panel, null);
  Object.assign(s.players[1], { x: 1360 });
  s.update(1 / 120, [{}, { interact: true }]);
  assert.equal(s.panel?.visible, true);
  const panel = s.panel,
    position = s.players.map((p) => [p.x, p.y]);
  const m = panel.balance;
  put(m, 0, 0);
  put(m, 0, 2);
  put(m, 1, 3);
  for (let i = 0; i < 120 * 8 && panel.visible; i++) s.update(1 / 120, [{ move: 1 }, { move: -1 }]);
  assert.deepEqual(
    s.players.map((p) => [p.x, p.y]),
    position,
  );
  for (let i = 0; i < 150; i++) s.update(1 / 120, [{}, {}]);
  assert.equal(s.scales.done, true);
  assert.equal(s.scales.gateProgress, 1);
  assert.equal(s.panel.visible, false);
  assert.ok(Number.isFinite(s.taskTimes[1]));
  const time = s.taskTimes[1];
  assert.deepEqual(
    s.players.map((p) => [p.x, p.y]),
    position,
    'world stays frozen while the puzzle is open',
  );
  assert.ok(!s.solids.some((r) => r.id === 'anubis-gate'));
  s.update(1 / 120, [{}, {}]);
  assert.equal(s.taskTimes[1], time);
  s.reset();
  assert.equal(s.scales.done, false);
  assert.equal(s.panel, null);
});
