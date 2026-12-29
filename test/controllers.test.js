import test from 'node:test';
import assert from 'node:assert/strict';
import {
  InputManager,
  inputMethods,
  KEYBOARD,
  gauntletInstruction,
  interactionBindings,
  shootInstruction,
} from '../src/core/input.js';
import { directionalTarget } from '../src/ui/ui.js';
import { Stage2 } from '../src/stages/stage02/stage02.js';
import { CHARACTERS } from '../src/entities/player/characters.js';

const nodeAt = (left, top, width = 80, height = 40) => ({
  getBoundingClientRect: () => ({
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
  }),
});
const padAt = (index, id = 'Wireless Controller') => ({
  index,
  id,
  connected: true,
  axes: [0, 0],
  buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
});
function setup(t, pads) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { getGamepads: () => pads },
  });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'navigator', descriptor);
    else delete globalThis.navigator;
  });
  const target = new EventTarget();
  const input = new InputManager(target);
  input.pads();
  const emit = (type, gamepad) => {
    const event = new Event(type);
    event.gamepad = gamepad;
    target.dispatchEvent(event);
  };
  return {
    input,
    emit,
    key: (code, type = 'keydown') => {
      const event = new Event(type, { cancelable: true });
      event.code = code;
      target.dispatchEvent(event);
    },
  };
}

test('the jungle vine accepts the mapped keyboard and controller buttons and shows their labels', (t) => {
  const pad = padAt(0, 'Sony DualSense');
  const { input, key } = setup(t, [pad]);
  input.assignments = [null, 0];
  const stage = new Stage2(CHARACTERS.slice(0, 2));
  stage.players.forEach((p, i) =>
    Object.assign(p, {
      x: stage.vine.grip.x - 6 + i * 4,
      y: stage.vine.grip.y - 12,
      grounded: false,
    }),
  );
  const bindings = interactionBindings(input.assignments, input.padSessions);
  assert.deepEqual(
    stage.getVineHints(bindings).map(({ binding }) => binding.label),
    ['Enter', '□'],
  );
  const step = () => {
    stage.update(1 / 120, input.sample());
    input.endFrame();
  };
  pad.buttons[2].pressed = true;
  step();
  assert.equal(stage.vine.occupant?.id, 1);
  assert.deepEqual(stage.getVineHints(bindings), []);
  step();
  assert.equal(stage.vine.occupant?.id, 1, 'holding the interact button does not drop the player');
  pad.buttons[0].pressed = true;
  step();
  assert.equal(stage.vine.occupant, null);
  assert.ok(stage.players[1].vy < 0);
  key('Enter');
  step();
  assert.equal(stage.vine.occupant?.id, 0);
  key('Enter', 'keyup');
  step();
  key('Enter');
  step();
  assert.equal(stage.vine.occupant, null);
  assert.ok(stage.players[0].vy > 0);

  input.assignments = [0, null];
  const controlled = new Stage2(CHARACTERS.slice(0, 2));
  const player = controlled.players[0];
  Object.assign(player, controlled.vine.hangingBounds(player), { grounded: false });
  const stepControlled = () => {
    controlled.update(1 / 120, input.sample());
    input.endFrame();
  };
  pad.buttons[0].pressed = pad.buttons[2].pressed = false;
  stepControlled();
  pad.buttons[2].pressed = true;
  stepControlled();
  assert.equal(controlled.vine.occupant, player);
  pad.buttons[2].pressed = false;
  stepControlled();
  pad.buttons[2].pressed = true;
  stepControlled();
  assert.equal(controlled.vine.occupant, null);
  assert.ok(player.vy > 0);
});

test('gameplay keys prevent browser defaults, ignore menus/text entry and clear on blur', (t) => {
  setup(t, []);
  let active = true;
  const keyEvent = (code, element, type = 'keydown') => {
    const event = new Event(type, { cancelable: true });
    event.code = code;
    if (element) Object.defineProperty(event, 'target', { value: element });
    return event;
  };
  const target = new EventTarget();
  const guarded = new InputManager(target, () => active);
  for (const code of ['ControlRight', 'KeyF', 'ArrowDown', 'Enter']) {
    const event = keyEvent(code, { tagName: 'BUTTON' });
    target.dispatchEvent(event);
    assert.ok(event.defaultPrevented);
  }
  assert.ok(guarded.sample(1)[1].shoot);
  active = false;
  assert.equal(guarded.sample(1)[1].shoot, false);
  const menuKey = keyEvent('ControlRight');
  target.dispatchEvent(menuKey);
  assert.equal(menuKey.defaultPrevented, false);
  active = true;
  for (const element of [{ tagName: 'TEXTAREA' }, { isContentEditable: true }]) {
    const event = keyEvent('KeyF', element);
    target.dispatchEvent(event);
    assert.equal(event.defaultPrevented, false);
    assert.equal(guarded.sample(0)[0].shoot, false);
  }
  target.dispatchEvent(keyEvent('ControlRight'));
  target.dispatchEvent(new Event('blur'));
  assert.equal(guarded.keys.size, 0);
  assert.equal(guarded.sample(1)[1].shoot, false);
});

test('spatial focus follows all four directions independent of DOM order and does not wrap', () => {
  const a = nodeAt(0, 0),
    b = nodeAt(100, 0),
    c = nodeAt(0, 60),
    d = nodeAt(100, 60);
  const nodes = [d, c, b, a];
  assert.equal(directionalTarget(nodes, a, 'right'), b);
  assert.equal(directionalTarget(nodes, a, 'down'), c);
  assert.equal(directionalTarget(nodes, b, 'left'), a);
  assert.equal(directionalTarget(nodes, b, 'down'), d);
  assert.equal(directionalTarget(nodes, d, 'up'), b);
  assert.equal(directionalTarget(nodes, c, 'right'), d);
  assert.equal(directionalTarget(nodes, a, 'up'), undefined);
  assert.equal(directionalTarget(nodes, a, 'left'), undefined);
  const below = nodeAt(0, 200),
    diagonal = nodeAt(100, 80);
  assert.equal(directionalTarget([a, diagonal, below], a, 'down'), below);
});

test('armed keyboard layout uses right Ctrl while unarmed controller retains west interaction', (t) => {
  const pads = [padAt(2)];
  const { input, key } = setup(t, pads);
  input.assignments = [2, null];
  key('ShiftRight');
  key('ShiftLeft');
  key('ControlLeft');
  assert.equal(input.sample(1)[1].shoot, false);
  input.endFrame();
  pads[0].buttons[2].pressed = true;
  key('KeyF');
  key('Enter');
  assert.equal(input.sample(1)[1].shoot, false, 'F is not the arrow-layout shoot key');
  input.endFrame();
  key('ArrowDown');
  key('ControlRight');
  const actions = input.sample(1);
  assert.equal(actions[0].shoot, false);
  assert.ok(actions[0].interactHeld);
  assert.ok(actions[1].shoot);
  assert.ok(actions[1].crouch);
  assert.ok(actions[1].interactHeld);
  input.endFrame();
  assert.ok(
    input.sample(1).every((action) => !action.shoot && !action.interact && action.interactHeld),
  );
});

test('WASD uses F and shoot ownership follows the sampled owner instead of a fixed player index', (t) => {
  const { input, key } = setup(t, []);
  key('KeyS');
  key('KeyF');
  key('ControlRight');
  const actions = input.sample(0);
  assert.equal(actions[0].shoot, true);
  assert.equal(actions[0].crouch, true);
  assert.equal(actions[1].shoot, false);
  input.endFrame();
  assert.equal(input.sample(0)[0].shoot, false);
});

test('the armed player shoots with the analog trigger only and keeps interacting on the west button', (t) => {
  const pads = [padAt(2, 'Xbox Controller')];
  const { input } = setup(t, pads);
  input.assignments = [null, 2];
  pads[0].buttons[2].pressed = true;
  const pickup = input.sample();
  assert.equal(pickup[1].interact, true);
  assert.equal(pickup[1].shoot, false);
  assert.equal(input.sample(1)[1].shoot, false);
  pads[0].buttons[2].pressed = false;
  input.sample(1);
  pads[0].buttons[2].pressed = true;
  const use = input.sample(1)[1];
  assert.equal(use.interact, true);
  assert.equal(use.shoot, false, 'the interact button never shoots');
  pads[0].buttons[2].pressed = false;
  pads[0].buttons[7].value = 0.7;
  pads[0].buttons[1].pressed = true;
  const shoot = input.sample(1)[1];
  assert.equal(shoot.shoot, true);
  assert.equal(shoot.crouch, true);
  assert.equal(shoot.interact, false);
  assert.equal(shoot.interactHeld, false);
  assert.equal(input.sample(1)[1].shoot, false);
  pads[0].buttons[4].pressed = true;
  assert.equal(input.sample(1)[1].interact, false, 'the shoulder button does nothing');
  assert.equal(interactionBindings(input.assignments, input.padSessions)[1].label, 'X');
  pads[0].buttons[7].value = 0.1;
  input.sample(1);
  pads[0].buttons[7].value = 0.6;
  assert.equal(input.sample(1)[1].shoot, true, 'analog threshold produces shoot edge');
});

test('controller families label pickup instructions and armed interaction hints correctly', () => {
  for (const [id, shoot, interact] of [
    ['Xbox Wireless Controller', 'RT', 'X'],
    ['Sony DualSense (Vendor: 054c)', 'R2', '□'],
    ['Nintendo Switch Pro (Vendor: 057e)', 'ZR', 'Y'],
    ['Unknown controller', 'rechter trigger', 'X'],
  ]) {
    assert.equal(
      shootInstruction({ type: 'controller', controllerId: id }),
      `Oh ja! Met ${shoot} kan ik schieten!`,
    );
    assert.equal(interactionBindings([null, 2], new Map([[2, { id }]]))[1].label, interact);
  }
  assert.equal(shootInstruction({ type: 'keyboard', layout: 0 }), 'Oh ja! Met F kan ik schieten!');
  assert.equal(
    shootInstruction({ type: 'keyboard', layout: 1 }),
    'Oh ja! Met Ctrl kan ik schieten!',
  );
});

test('D-pad and dominant stick axis expose four directional edges; action mappings stay intact', (t) => {
  const pad = padAt(3);
  const { input, key } = setup(t, [pad]);
  for (const [index, direction] of [
    [12, 'up'],
    [13, 'down'],
    [14, 'left'],
    [15, 'right'],
  ]) {
    pad.buttons[index].pressed = true;
    assert.equal(input.sampleUI().direction, direction);
    assert.equal(input.sampleUI().direction, 0);
    pad.buttons[index].pressed = false;
    input.sampleUI();
  }
  for (const [axes, direction] of [
    [[0.2, -0.9], 'up'],
    [[0, 0.9], 'down'],
    [[-0.9, 0.2], 'left'],
    [[0.9, 0], 'right'],
  ]) {
    pad.axes = axes;
    assert.equal(input.sampleUI().direction, direction);
    pad.axes = [0, 0];
    input.sampleUI();
  }
  input.assignments = [3, null];
  pad.buttons[0].pressed = pad.buttons[1].pressed = pad.buttons[9].pressed = true;
  assert.deepEqual(input.sampleUI(), { direction: 0, confirm: true, back: true, menu: true });
  assert.equal(input.sample()[0].crouch, true);
  pad.buttons[1].pressed = false;
  key('KeyS');
  assert.equal(input.sample()[0].crouch, false);
});

test('stick down crouches, walking diagonally does not, and a crouched player can crawl', (t) => {
  const pad = padAt(3);
  const { input } = setup(t, [pad]);
  input.assignments = [3, null];
  const crouch = (...axes) => {
    pad.axes = axes;
    return input.sample()[0].crouch;
  };
  assert.equal(crouch(0, 0.5), false, 'a light push is not enough');
  assert.equal(crouch(0.7, 0.7), false, 'diagonal walking stays upright');
  assert.equal(crouch(1, 0.3), false);
  assert.equal(crouch(0.1, 0.9), true);
  assert.equal(crouch(0.7, 0.6), true, 'crawling sideways keeps the crouch');
  assert.equal(input.sample()[0].move, 0.7);
  assert.equal(crouch(1, 0.2), false);
  assert.equal(crouch(0, -1), false);
  assert.equal(input.sample()[0].up, true);
  assert.equal(crouch(0, 1), true);
  input.clear();
  assert.equal(crouch(0.7, 0.7), false, 'a pause lets go of the crouch');
});

test('equal-name controllers remain independent and disconnect clears only the matching assignment', (t) => {
  const first = padAt(2),
    second = padAt(5);
  const pads = [null, null, first, null, null, second];
  const { input, emit } = setup(t, pads);
  input.assignments = [2, 5];
  pads[2] = null;
  emit('gamepaddisconnected', first);
  assert.deepEqual(input.assignments, [null, 5]);
  pads[7] = padAt(7);
  emit('gamepadconnected', pads[7]);
  assert.deepEqual(input.assignments, [7, 5]);
  pads[7] = padAt(7, 'Different controller');
  input.pads();
  assert.deepEqual(input.assignments, [7, 5]);
  pads[5] = null;
  input.pads();
  assert.deepEqual(input.assignments, [7, null]);
  pads[7] = null;
  input.pads();
  assert.deepEqual(input.assignments, [null, null]);
});

test('first detected controller is assigned automatically without replacing or duplicating assignments', (t) => {
  const pads = [padAt(2)];
  const { input, emit } = setup(t, pads);
  assert.deepEqual(input.assignments, [2, null]);
  pads.push(padAt(5));
  emit('gamepadconnected', pads[1]);
  assert.deepEqual(input.assignments, [2, null]);
  input.assignments = [5, 2];
  pads.push(padAt(8));
  emit('gamepadconnected', pads[2]);
  assert.deepEqual(input.assignments, [5, 2]);
  input.assignments[0] = null;
  pads.push(padAt(9));
  emit('gamepadconnected', pads[3]);
  assert.deepEqual(input.assignments, [5, 2]);
});

test('assignments determine one input source and unique keyboard layouts for every combination', (t) => {
  const pads = [padAt(2), padAt(5)];
  const { input, key } = setup(t, pads);
  const idle = {
    move: 0,
    jump: false,
    crouch: false,
    up: false,
    interact: false,
    interactHeld: false,
    shoot: false,
  };
  for (const [assignments, layouts] of [
    [
      [null, null],
      [0, 1],
    ],
    [
      [2, null],
      [null, 1],
    ],
    [
      [null, 5],
      [1, null],
    ],
    [
      [2, 5],
      [null, null],
    ],
  ]) {
    input.assignments = assignments;
    assert.deepEqual(
      inputMethods(assignments).map((method) => method.layout ?? null),
      layouts,
    );
    const activeLayouts = layouts.filter((layout) => layout !== null);
    assert.equal(new Set(activeLayouts).size, activeLayouts.length);
    input.clear();
    for (const mapping of KEYBOARD) {
      for (const action of ['right', 'jump', 'crouch', 'interact']) {
        key(mapping[action]);
      }
    }
    const actions = input.sample();
    layouts.forEach((layout, player) => {
      assert.deepEqual(
        actions[player],
        layout === null
          ? idle
          : {
              move: 1,
              jump: true,
              crouch: true,
              up: true,
              interact: true,
              interactHeld: true,
              shoot: false,
            },
      );
    });
    input.clear();
    key('KeyD');
    assert.deepEqual(
      input.sample().map((action) => action.move),
      layouts.map((layout) => (layout === 0 ? 1 : 0)),
    );
    input.clear();
    key('ArrowRight');
    assert.deepEqual(
      input.sample().map((action) => action.move),
      layouts.map((layout) => (layout === 1 ? 1 : 0)),
    );
  }
  input.clear();
  input.assignments = [2, 5];
  pads[0].axes[0] = 1;
  pads[0].buttons[0].pressed = pads[0].buttons[1].pressed = pads[0].buttons[2].pressed = true;
  const actions = input.sample();
  assert.deepEqual(actions[0], {
    move: 1,
    jump: true,
    crouch: true,
    up: false,
    interact: true,
    interactHeld: true,
    shoot: false,
  });
  assert.deepEqual(actions[1], idle);
});

test('disconnect restores Arrow Keys for the remaining keyboard player and WASD/arrows when both disconnect', (t) => {
  const first = padAt(2),
    second = padAt(5);
  const pads = [first, second];
  const { input, emit, key } = setup(t, pads);
  input.assignments = [2, 5];
  pads[0] = null;
  emit('gamepaddisconnected', first);
  key('ArrowRight');
  assert.deepEqual(inputMethods(input.assignments), [
    { type: 'keyboard', layout: 1 },
    { type: 'controller', index: 5 },
  ]);
  assert.deepEqual(
    input.sample().map((action) => action.move),
    [1, 0],
  );
  pads[1] = null;
  emit('gamepaddisconnected', second);
  assert.deepEqual(inputMethods(input.assignments), [
    { type: 'keyboard', layout: 0 },
    { type: 'keyboard', layout: 1 },
  ]);
  assert.deepEqual(
    input.sample().map((action) => action.move),
    [0, 1],
  );
});

test('the gauntlet has its own button for either player, on keyboard and controller', (t) => {
  const pads = [padAt(2, 'DualSense')];
  const { input, key } = setup(t, pads);
  input.assignments = [null, null];
  for (const [owner, code, other] of [
    [0, 'KeyQ', 'ControlRight'],
    [1, 'ControlRight', 'KeyQ'],
  ]) {
    key(other);
    assert.equal(input.sample(1 - owner, owner)[owner].gauntletHeld, false);
    key(other, 'keyup');
    key(code);
    const actions = input.sample(1 - owner, owner);
    assert.equal(actions[owner].gauntletHeld, true);
    assert.equal(actions[owner].shoot, false);
    assert.equal(actions[1 - owner].gauntletHeld, undefined);
    // It stays on for as long as the key is down.
    assert.equal(input.sample(1 - owner, owner)[owner].gauntletHeld, true);
    key(code, 'keyup');
    assert.equal(input.sample(1 - owner, owner)[owner].gauntletHeld, false);
  }
  input.assignments = [2, null];
  for (const [button, beam] of [
    [7, true],
    [2, false],
  ]) {
    pads[0].buttons[button].pressed = true;
    const [first] = input.sample(1, 0);
    assert.equal(first.gauntletHeld, beam);
    assert.equal(first.interact, !beam);
    pads[0].buttons[button].pressed = false;
    input.sample(1, 0);
  }
  const labels = interactionBindings([2, null], new Map([[2, { id: 'DualSense' }]]), 0);
  assert.equal(labels[0].label, '□');
  assert.equal(labels[0].gauntletLabel, 'R2');
  assert.match(gauntletInstruction({ type: 'keyboard', layout: 0 }), /Met Q /);
  assert.match(gauntletInstruction({ type: 'keyboard', layout: 1 }), /Met Ctrl /);
});
