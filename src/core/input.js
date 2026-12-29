export const KEYBOARD = [
  { left: 'KeyA', right: 'KeyD', jump: 'KeyW', crouch: 'KeyS', interact: 'KeyE' },
  {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    jump: 'ArrowUp',
    crouch: 'ArrowDown',
    interact: 'Enter',
  },
];
export const GAMEPAD_INTERACT = { button: 2, label: 'X' };
export const SHOOT_KEY = 'KeyF';
export const SHOOT_KEYS = ['KeyF', 'ControlRight'];
// Firing the staff, the blaster or the gauntlet: only the right trigger.
export const GAMEPAD_SHOOT = { button: 7, label: 'RT' };
// Stick down crouches. It has to point clearly down, so walking diagonally never crouches; once
// crouched it may roll sideways, which lets a player crawl with the stick alone.
const STICK_CROUCH = { start: 0.6, stop: 0.4, steep: 1.5 };

export function controllerButtons(id = '') {
  if (/nintendo|switch|057e/i.test(id)) return { west: 'Y', trigger: 'ZR', jump: 'B' };
  if (/playstation|dualshock|dualsense|sony|054c/i.test(id))
    return { west: '□', trigger: 'R2', jump: '✕' };
  if (/xbox|xinput|045e/i.test(id)) return { west: 'X', trigger: 'RT', jump: 'A' };
  return { west: 'X', trigger: 'rechter trigger', jump: 'A', unknown: true };
}

export function shootInstruction(method = { type: 'keyboard', layout: 1 }) {
  if (method.type === 'keyboard')
    return `Oh ja! Met ${method.layout === 0 ? 'F' : 'Ctrl'} kan ik schieten!`;
  return `Oh ja! Met ${controllerButtons(method.controllerId).trigger} kan ik schieten!`;
}

// The relic gauntlet of Stage 3 has its own button: Q or right Ctrl, and on a controller the
// same trigger that fires the staff.
export const GAUNTLET_KEYS = ['KeyQ', 'ControlRight'];
export function gauntletInstruction(method = { type: 'keyboard', layout: 1 }) {
  if (method.type === 'keyboard')
    return `Sterk! Met ${method.layout === 0 ? 'Q' : 'Ctrl'} schiet ik een straal. Vasthouden tilt stenen op.`;
  return `Sterk! Met ${controllerButtons(method.controllerId).trigger} schiet ik een straal. Vasthouden tilt stenen op.`;
}

export function interactionBindings(assignments, sessions = new Map(), gauntletOwner = null) {
  const methods = inputMethods(assignments);
  // With two controllers both players can see the same button: dots tell whose it is.
  const dotted = methods.every(({ type }) => type === 'controller');
  return methods.map((method, player) => {
    if (method.type === 'controller') {
      const buttons = controllerButtons(sessions.get(method.index)?.id);
      return {
        kind: 'controller',
        label: buttons.west,
        ...(player === gauntletOwner
          ? { gauntletLabel: buttons.unknown ? GAMEPAD_SHOOT.label : buttons.trigger }
          : {}),
        ...(dotted ? { dots: player + 1 } : {}),
        moveLabel: 'Stick / D-pad',
        jumpLabel: buttons.jump,
      };
    }
    const keys = KEYBOARD[method.layout];
    const display = (code) =>
      ({ ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑' })[code] ?? code.replace(/^Key/, '');
    return {
      kind: 'keyboard',
      label: display(keys.interact),
      ...(player === gauntletOwner ? { gauntletLabel: method.layout === 0 ? 'Q' : 'Ctrl' } : {}),
      moveLabel: `${display(keys.left)} / ${display(keys.right)}`,
      jumpLabel: display(keys.jump),
    };
  });
}
export function inputMethods(assignments) {
  const hasController = assignments.some((index) => index !== null);
  return assignments.map((index, player) =>
    index !== null
      ? { type: 'controller', index }
      : { type: 'keyboard', layout: hasController ? 1 : player },
  );
}

export function inputMethodLabel(method) {
  return method.type === 'controller'
    ? `Controller ${method.index + 1}`
    : `Keyboard · ${method.layout === 0 ? 'WASD' : 'Pijltjestoetsen'}`;
}

export class InputManager {
  constructor(target = window, isGameplayActive = () => true) {
    this.isGameplayActive = isGameplayActive;
    this.textInputFocused = false;
    this.keys = new Set();
    this.pressed = new Set();
    this.previousPads = new Map();
    this.previousUI = new Map();
    this.previousCraftPads = new Map();
    this.stickCrouch = [false, false];
    this.assignments = [null, null];
    this.padSessions = new Map();
    this.nextPadSession = 0;
    target.addEventListener('gamepaddisconnected', ({ gamepad }) => {
      if (this.padSessions.get(gamepad.index)?.id === gamepad.id) this.forgetPad(gamepad.index);
    });
    target.addEventListener('gamepadconnected', ({ gamepad }) => {
      this.forgetPad(gamepad.index);
      this.pads();
    });
    const codes = new Set([
      ...KEYBOARD.flatMap((m) => Object.values(m)),
      'Escape',
      'KeyQ',
      'Backspace',
      ...SHOOT_KEYS,
    ]);
    const isTextInput = (element) =>
      !!element?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(element?.tagName);
    target.addEventListener('focusin', (e) => {
      this.textInputFocused = isTextInput(e.target);
      if (this.textInputFocused) this.clear();
    });
    target.addEventListener('focusout', () => {
      this.textInputFocused = false;
    });
    target.addEventListener('keydown', (e) => {
      if (!codes.has(e.code) || isTextInput(e.target)) return;
      if (e.code !== 'Escape' && !this.isGameplayActive()) return;
      e.preventDefault();
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    target.addEventListener('keyup', (e) => {
      if (codes.has(e.code) && this.isGameplayActive() && !isTextInput(e.target))
        e.preventDefault();
      this.keys.delete(e.code);
    });
    target.addEventListener('blur', () => this.clear());
  }
  pads() {
    const pads = Array.from(navigator.getGamepads?.() ?? []).filter(
      (pad) => pad && pad.connected !== false,
    );
    for (const [index, session] of this.padSessions) {
      if (!pads.some((pad) => pad.index === index && pad.id === session.id)) this.forgetPad(index);
    }
    let detected = false;
    for (const pad of pads) {
      if (!this.padSessions.has(pad.index)) {
        this.padSessions.set(pad.index, { id: pad.id, serial: ++this.nextPadSession });
        detected = true;
      }
    }
    if (detected && this.assignments[0] === null) {
      this.assignments[0] =
        pads.find((pad) => !this.assignments.includes(pad.index))?.index ?? null;
    }
    return pads;
  }
  forgetPad(index) {
    this.assignments = this.assignments.map((assigned, player) => {
      if (assigned !== index) return assigned;
      this.previousPads.delete(player);
      return null;
    });
    this.padSessions.delete(index);
    this.previousUI.delete(index);
  }
  sampleUI() {
    const pads = this.pads();
    const actions = { direction: 0, confirm: false, back: false, menu: false };
    const previous = this.previousUI;
    this.previousUI = new Map();
    for (const pad of pads) {
      const buttons = pad.buttons.map((button) => button.pressed);
      const direction = buttons[12]
        ? 'up'
        : buttons[13]
          ? 'down'
          : buttons[14]
            ? 'left'
            : buttons[15]
              ? 'right'
              : Math.max(Math.abs(pad.axes[0] ?? 0), Math.abs(pad.axes[1] ?? 0)) <= 0.5
                ? 0
                : Math.abs(pad.axes[0] ?? 0) > Math.abs(pad.axes[1] ?? 0)
                  ? pad.axes[0] < 0
                    ? 'left'
                    : 'right'
                  : pad.axes[1] < 0
                    ? 'up'
                    : 'down';
      const last = previous.get(pad.index);
      if (direction && direction !== last?.direction) actions.direction = direction;
      actions.confirm ||= !!buttons[0] && !last?.buttons[0];
      actions.back ||= !!buttons[1] && !last?.buttons[1];
      actions.menu ||= !!buttons[9] && !last?.buttons[9];
      this.previousUI.set(pad.index, { buttons, direction });
    }
    return actions;
  }
  methodFor(player) {
    const method = inputMethods(this.assignments)[player];
    return method.type === 'controller'
      ? { ...method, controllerId: this.padSessions.get(method.index)?.id }
      : method;
  }
  sampleCrafting(player) {
    const pads = this.pads();
    const method = this.methodFor(player);
    if (method.type === 'keyboard') {
      const keys = KEYBOARD[method.layout];
      return {
        player,
        method,
        x: Number(this.keys.has(keys.right)) - Number(this.keys.has(keys.left)),
        y: Number(this.keys.has(keys.crouch)) - Number(this.keys.has(keys.jump)),
        primary: this.pressed.has(keys.interact),
        cancel: this.pressed.has(method.layout === 0 ? 'KeyQ' : 'Backspace'),
        close: this.pressed.has('Escape'),
      };
    }
    const pad = pads.find((p) => p.index === method.index);
    const buttons = pad?.buttons.map((button) => button.pressed || button.value > 0.5) ?? [];
    const previous = this.previousCraftPads.get(player);
    const last =
      previous && previous.serial === this.padSessions.get(method.index)?.serial
        ? previous.buttons
        : [];
    this.previousCraftPads.set(player, {
      serial: this.padSessions.get(method.index)?.serial,
      buttons,
    });
    const x = pad?.axes[0] ?? 0,
      y = pad?.axes[1] ?? 0;
    const magnitude = Math.hypot(x, y);
    const response = Math.max(0, Math.min(1, (magnitude - 0.2) / 0.8)) ** 1.5;
    return {
      player,
      method,
      x:
        magnitude > 0.2
          ? (x / magnitude) * response
          : Number(!!buttons[15]) - Number(!!buttons[14]),
      y:
        magnitude > 0.2
          ? (y / magnitude) * response
          : Number(!!buttons[13]) - Number(!!buttons[12]),
      primary: !!buttons[0] && !last[0],
      cancel: !!buttons[1] && !last[1],
      close: !!buttons[9] && !last[9],
      targetStep:
        (buttons[14] && !last[14]) || (buttons[12] && !last[12])
          ? -1
          : (buttons[15] && !last[15]) || (buttons[13] && !last[13])
            ? 1
            : 0,
      dpadActive: !!(buttons[12] || buttons[13] || buttons[14] || buttons[15]),
      vibrate: () => {
        try {
          const effect = pad?.vibrationActuator?.playEffect?.('dual-rumble', {
            duration: 35,
            strongMagnitude: 0.12,
            weakMagnitude: 0.2,
          });
          effect?.catch(() => {});
        } catch {
          /* Haptics are optional. */
        }
      },
    };
  }
  stickCrouches(player, pad) {
    const x = Math.abs(pad?.axes[0] ?? 0),
      y = pad?.axes[1] ?? 0,
      { start, stop, steep } = STICK_CROUCH;
    this.stickCrouch[player] = this.stickCrouch[player] ? y > stop : y > start && y > x * steep;
    return this.stickCrouch[player];
  }
  sample(weaponOwner = null, gauntletOwner = null) {
    const pads = this.pads();
    const active = this.isGameplayActive() && !this.textInputFocused;
    if (!active) {
      this.keys.clear();
      this.pressed.clear();
    }
    return inputMethods(this.assignments).map((method, index) => {
      const pad = method.type === 'controller' ? pads.find((p) => p.index === method.index) : null;
      const mapping = method.type === 'keyboard' ? KEYBOARD[method.layout] : null;
      const held = (action) => !!mapping && this.keys.has(mapping[action]);
      const pressed = (action) => !!mapping && this.pressed.has(mapping[action]);
      const buttons = pad?.buttons.map((b) => b.pressed || b.value > 0.5) ?? [];
      const previous = this.previousPads.get(index) ?? [];
      const armed = index === weaponOwner;
      const gloved = index === gauntletOwner;
      const interactButton = GAMEPAD_INTERACT.button;
      this.previousPads.set(index, buttons);
      const axis = pad?.axes[0] ?? 0;
      const padMove = Math.abs(axis) > 0.22 ? axis : (buttons[15] ? 1 : 0) - (buttons[14] ? 1 : 0);
      return {
        move: Math.max(-1, Math.min(1, Number(held('right')) - Number(held('left')) + padMove)),
        jump: pressed('jump') || !!(buttons[0] && !previous[0]),
        crouch: this.stickCrouches(index, pad) || held('crouch') || !!buttons[1] || !!buttons[13],
        // Held up (jump key, d-pad up or stick up) for continuous controls such as a winch.
        up: held('jump') || !!buttons[12] || (pad?.axes[1] ?? 0) < -0.5,
        interact: pressed('interact') || !!(buttons[interactButton] && !previous[interactButton]),
        interactHeld: held('interact') || !!buttons[interactButton],
        shoot:
          active &&
          armed &&
          ((!!mapping && this.pressed.has(SHOOT_KEYS[method.layout])) ||
            !!(buttons[GAMEPAD_SHOOT.button] && !previous[GAMEPAD_SHOOT.button])),
        ...(gloved
          ? {
              gauntletHeld:
                active &&
                ((!!mapping && this.keys.has(GAUNTLET_KEYS[method.layout])) ||
                  !!buttons[GAMEPAD_SHOOT.button]),
            }
          : {}),
      };
    });
  }
  endFrame() {
    this.pressed.clear();
  }
  clear() {
    this.keys.clear();
    this.pressed.clear();
    this.previousPads.clear();
    this.stickCrouch.fill(false);
  }
}
