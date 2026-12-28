import test from 'node:test';
import assert from 'node:assert/strict';
import { AnubisBalance } from '../src/stages/stage03/anubisBalance.js';
import { SCALE_ITEMS, ANUBIS, balancedSelections } from '../src/stages/stage03/anubisConfig.js';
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
test('both grounded players must approach Anubis; completion is once-only and extends the stone staircase', () => {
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
import { AnubisPanel } from '../src/stages/stage03/anubisPanel.js';
import { scaleHome, scalePan } from '../src/stages/stage03/anubisConfig.js';
import { InputManager } from '../src/core/input.js';

test('both panels can pick and place in the same frame and cancelling one never clears the partner', () => {
  const p = new AnubisPanel(() => {});
  p.open();
  p.update(1 / 120, {}, [{ crafting: { primary: true } }, { crafting: { primary: true } }]);
  assert.equal(p.balance.held[0].item.owner, 0);
  assert.equal(p.balance.held[1].item.owner, 1);
  p.cancelPointer(0);
  assert.equal(p.balance.held[0], null);
  assert.ok(p.balance.held[1]);
  p.cursors[0] = scaleHome(0, 0);
  p.update(1 / 120, {}, [{ crafting: { primary: true } }, {}]);
  p.cursors = [scalePan(0, p.balance.angle), scalePan(1, p.balance.angle)];
  p.update(1 / 120, {}, [{ crafting: { primary: true } }, { crafting: { primary: true } }]);
  assert.deepEqual(p.balance.weights, [1, 2]);
  for (let i = 0; i < 120; i++) p.update(1 / 120, {}, [{}, {}]);
  const pos = p.positions[0][0];
  p.pointerDown(pos);
  p.update(1 / 120, {}, [{}, {}]);
  assert.equal(p.balance.held[0].item.id, 'feather');
  assert.deepEqual(p.balance.weights, [0, 2]);
  p.pointerDown(scaleHome(0, 0));
  p.update(1 / 120, {}, [{}, {}]);
  assert.deepEqual(p.balance.weights, [0, 2]);
  p.close();
  p.open();
  assert.deepEqual(p.balance.weights, [0, 2]);
});
test('independent keyboard layouts and two gamepad button edges feed the existing input path', (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const pads = [0, 1].map((index) => ({
    index,
    id: index ? 'Sony DualSense' : 'Xbox Controller',
    connected: true,
    axes: [0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
  }));
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { getGamepads: () => pads },
  });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'navigator', descriptor);
    else delete globalThis.navigator;
  });
  const target = new EventTarget(),
    input = new InputManager(target),
    p = new AnubisPanel(() => {});
  p.open();
  input.pads();
  input.assignments = [0, 1];
  const step = () =>
    p.update(
      1 / 120,
      {},
      [0, 1].map((id) => ({ crafting: input.sampleCrafting(id) })),
    );
  step();
  pads.forEach((pad) => (pad.buttons[0].pressed = true));
  step();
  assert.ok(p.balance.held.every(Boolean));
  step();
  assert.ok(p.balance.held.every(Boolean), 'holding primary must not place on a second tick');
  pads[0].buttons[1].pressed = true;
  step();
  assert.equal(p.balance.held[0], null);
  assert.ok(p.balance.held[1]);
  assert.equal(p.methods[0].controllerId, 'Xbox Controller');
  assert.equal(p.methods[1].controllerId, 'Sony DualSense');
  p.cancelPointer();
  input.assignments = [null, null];
  input.pressed.add('KeyE');
  input.pressed.add('Enter');
  step();
  assert.ok(p.balance.held.every(Boolean));
  input.endFrame();
  step();
  assert.ok(p.balance.held.every(Boolean));
});
test('autoplay resumes a partly changed puzzle by removing extra items using normal panel inputs', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.devSkip('lower');
  s.players.forEach((p, id) => Object.assign(p, { x: 1295 + id * 65 }));
  s.update(1 / 120, [{ interact: true }, {}]);
  const p = s.panel;
  put(p.balance, 0, 5);
  put(p.balance, 1, 1);
  p.balance.pick(0, 4);
  const before = s.players.map((p) => [p.x, p.y]);
  s.startAutoplay();
  assert.deepEqual(
    s.players.map((p) => [p.x, p.y]),
    before,
  );
  // Autoplay continues to the top of the pyramid after the scales.
  for (let i = 0; i < 120 * 150 && s.autoplay.active; i++) s.update(1 / 120, []);
  assert.equal(s.scales.done, true);
  assert.equal(s.autoplay.active, false);
  assert.ok(Number.isFinite(s.taskTimes[1]));
});
test('stairs emerge only after success, match visible collision, support climbing and reset', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.devSkip('lower');
  assert.deepEqual(s.scales.steps, []);
  s.scales.done = true;
  s.scales.update(0.2, s, [{}, {}]);
  assert.ok(s.scales.steps[0].w > 0 && s.scales.steps[0].w < ANUBIS.steps[0].w);
  s.scales.update(2, s, [{}, {}]);
  assert.deepEqual(s.scales.steps, ANUBIS.steps);
  s.players.forEach((p, id) =>
    Object.assign(p, { x: 1465 + id * 40, y: 2500 - p.h, grounded: false, vy: 0 }),
  );
  for (let i = 0; i < 120; i++) s.update(1 / 120, [{}, {}]);
  assert.ok(s.players.every((p) => p.grounded && p.y + p.h === ANUBIS.steps[0].y));
  assert.equal(s.scales.upperDoorActivated, false);
  s.reset();
  assert.deepEqual(s.scales.steps, []);
  assert.ok(s.atmosphere.lights.every((l) => !l.lit));
});
test('braziers ignite on approach, fade in and remain lit; Anubis speaks before interaction', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.devSkip('lower');
  s.update(1 / 120, [{}, {}]);
  assert.equal(s.atmosphere.lights[0].lit, true);
  assert.equal(s.atmosphere.lights[3].lit, false);
  assert.ok(s.atmosphere.lights[0].strength > 0 && s.atmosphere.lights[0].strength < 1);
  s.players.forEach((p, id) => Object.assign(p, { x: 1300 + id * 50, grounded: true }));
  s.update(1 / 120, [{}, {}]);
  assert.equal(s.scales.speaking, true);
  assert.equal(s.panel, null);
  assert.equal(s.atmosphere.lights[0].lit, true);
  s.update(1 / 120, [{ interact: true }, {}]);
  assert.equal(s.panel.visible, true);
});

test('both characters can jump up every deployed step using ordinary movement', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.devSkip('lower');
  s.scales.done = true;
  s.scales.gateProgress = 1;
  s.players.forEach((p, id) =>
    Object.assign(p, { x: 1380 + id * 28, y: 2600 - p.h, grounded: true, vy: 0 }),
  );
  for (const step of ANUBIS.steps) {
    let reached = false;
    for (let i = 0; i < 360; i++) {
      const a = s.players.map((p, id) => ({
        move:
          Math.abs(p.x - (step.x + 8 + id * 28)) > 2 ? Math.sign(step.x + 8 + id * 28 - p.x) : 0,
        jump: p.grounded && p.y + p.h > step.y + 1,
      }));
      s.update(1 / 120, a);
      if (s.players.every((p) => p.grounded && Math.abs(p.y + p.h - step.y) < 1)) {
        reached = true;
        break;
      }
    }
    assert.ok(reached, 'unreachable ' + step.id);
  }
});
