import { overlaps } from '../../../core/physics/collision.js';
import { LAND, WIND_TEMPLE } from '../stage02Layout.js';
import { AGILITY, STRENGTH } from '../powers/ancientEnergy.js';
import { createShrinkState, inReach, setPlayerScale, updateShrink } from '../gate/forgottenGate.js';
import { UnclogTask } from './unclogTask.js';

export const VALVE_TIME = 0.6;
export const BURST_TIME = 1.6;
// Entry: Agility drops into the mouth, Strength throws a rope, Agility hangs, window opens.
export const ENTRY = { sink: 0.4, call: 0.5, throw: 1.1, hang: 1.6, open: 3.2 };
const LIFT_SPEED = 150;
const FLOAT_FALL = 170;
const GRAVITY = 1600;
const LOWER_SPEED = 220;
const HAUL_SPEED = 85;
const HAUL_NUDGE = 2.5;
const { rope: ROPE, ledge: LEDGE, beam: BEAM } = WIND_TEMPLE;
const centerX = (rect) => rect.x + rect.w / 2;
const feet = (player) => player.y + player.h;
const standsOn = (player, surface) =>
  player.grounded &&
  Math.abs(feet(player) - surface.y) <= 1 &&
  centerX(player) >= surface.x &&
  centerX(player) <= surface.x + surface.w;

// Task 02 – De Windtempel. First both unclog the facility exhaust pipe together
// (Agility jumps small into the pipe mouth, hangs on Strength's rope and cleans the pipe
// from the inside in its own window). Then Strength turns its heavy distributor valve; the selected mask blows a
// strong current, which lifts only a shrunk Agility. At the top
// Agility lowers a rope and hauls Strength up; together they open the Stage 3 portal.
export class WindTemple {
  constructor() {
    this.unclog = new UnclogTask();
    this.unclogged = false;
    this.burstAt = null;
    this.entry = null;
    this.valve = { index: 0, from: 0, t: 1 };
    this.size = createShrinkState();
    this.rope = { length: ROPE.up - ROPE.top, state: 'up', occupant: null, idle: 0 };
    this.portalOpenAt = null;
    this.entered = new Set();
    this.doneAt = null;
    this.effects = [];
    this.inWind = false;
  }

  static solids() {
    const { ledgeA, ledgeB, ledge, pillar, beam } = WIND_TEMPLE;
    return [ledgeA, ledgeB, ledge, pillar, beam];
  }

  // The vent that blows now: the valve's mask, once the pipe is clear and the valve rests.
  get activeVent() {
    if (!this.unclogged || this.valve.t < 1) return null;
    if (this.burstAt !== null && this.age - this.burstAt < BURST_TIME * 0.4) return null;
    return this.valve.index;
  }

  get gripY() {
    return ROPE.top + this.rope.length;
  }

  ropeGrip() {
    return { x: ROPE.x, y: this.gripY, w: 0, h: 0 };
  }

  // The object a player would use now, for interaction hints and presses.
  target(player) {
    if (!player.grounded || this.entered.has(player.id) || this.rope.occupant === player.id)
      return null;
    if (this.portalOpenAt !== null && inReach(player, WIND_TEMPLE.portal, 4)) return 'portal';
    if (
      this.rope.state === 'down' &&
      this.rope.occupant === null &&
      Math.abs(centerX(player) - ROPE.x) <= 26 &&
      standsOn(player, LAND.nearBank)
    )
      return 'rope';
    if (inReach(player, WIND_TEMPLE.lier, 18) && standsOn(player, BEAM)) return 'lier';
    const { valve } = WIND_TEMPLE;
    const valveRect = { x: valve.x - valve.r, y: valve.y - valve.r, w: valve.r * 2, h: 40 };
    const atValve = inReach(player, valveRect, 14) && standsOn(player, LAND.nearBank);
    // Strength reaches for the valve first, Agility for the rune.
    if (atValve && player.id === STRENGTH) return 'valve';
    if (inReach(player, WIND_TEMPLE.rune) && standsOn(player, LAND.nearBank)) return 'rune';
    if (atValve) return 'valve';
    return null;
  }

  canUse(id, target) {
    if (target === 'valve' || target === 'rope') return id === STRENGTH;
    if (target === 'rune') return id === AGILITY && ['normal', 'small'].includes(this.size.phase);
    if (target === 'lier') return this.rope.occupant === null || id !== this.rope.occupant;
    return target === 'portal';
  }

  frozen(id) {
    return (
      this.unclog.visible ||
      this.entry !== null ||
      this.entered.has(id) ||
      this.rope.occupant === id ||
      (id === AGILITY && ['shrinking', 'growing'].includes(this.size.phase))
    );
  }

  effect(kind, rect, time, color) {
    this.effects.push({ kind, x: centerX(rect), y: rect.y + rect.h, at: time, color });
  }

  interact(id, stage) {
    const player = stage.players[id];
    const target = this.target(player);
    if (!target) return false;
    if (target === 'valve') {
      if (id !== STRENGTH) {
        stage.say(AGILITY, 'Oei, te zwaar voor mij.', { cooldown: 5 });
        return true;
      }
      if (!this.unclogged) {
        stage.say(STRENGTH, 'Er komt nog niks door. De buis zit verstopt.', { cooldown: 5 });
        return true;
      }
      if (this.valve.t < 1) return true;
      this.valve = { index: (this.valve.index + 1) % 3, from: this.valve.index, t: 0 };
      stage.sounds.stone?.(VALVE_TIME);
      return true;
    }
    if (target === 'rune') {
      if (id !== AGILITY) {
        stage.say(STRENGTH, 'Het symbool reageert niet op mijn kracht.', { cooldown: 5 });
        return true;
      }
      if (this.size.phase === 'small') {
        if (!this.fits(player, 1, stage)) return false;
        Object.assign(this.size, { phase: 'growing', t: 0 });
        this.effect('grow', player, stage.time);
      } else Object.assign(this.size, { phase: 'shrinking', t: 0, entered: false, outside: 0 });
      if (this.size.phase === 'shrinking') this.effect('shrink', player, stage.time);
      stage.sounds.magic?.();
      return true;
    }
    if (target === 'rope') {
      if (id !== STRENGTH) {
        stage.say(AGILITY, 'Ik hou het niet lang vol aan dat touw.', { cooldown: 5 });
        return true;
      }
      this.rope.occupant = id;
      this.rope.idle = 0;
      Object.assign(player, { vx: 0, vy: 0, swingMomentum: 0 });
      this.holdOnRope(player);
      return true;
    }
    if (target === 'lier') {
      if (this.rope.occupant !== null) return false;
      if (this.rope.state === 'up') {
        this.rope.state = 'lowering';
        stage.sounds.stone?.(1.2);
        stage.sayOnce('lier', [[AGILITY, 'Pak het touw, ik draai je omhoog!']]);
      } else if (this.rope.state === 'down') this.rope.state = 'raising';
      return true;
    }
    if (target === 'portal') {
      this.entered.add(id);
      this.effect('shrink', player, stage.time, '#7fe6ff');
      stage.sounds.magic?.();
      if (this.entered.size < stage.players.length)
        stage.say(id, 'Kom je ook? Ik wacht in het portaal!', { cooldown: 6 });
      return true;
    }
    return false;
  }

  // Runs before the players move. Returns the ids whose interact press was used here.
  update(dt, stage, inputs) {
    const { players, time } = stage;
    this.age = time;
    const used = new Set();
    if (this.unclog.visible) {
      // The window takes both players' controls; the world waits.
      const result = this.unclog.update(dt, inputs, stage);
      if (result) this.climbOut(stage, result === 'done');
      players.forEach((_, id) => used.add(id));
      return used;
    }
    if (this.entry) {
      this.updateEntry(dt, stage);
      players.forEach((_, id) => used.add(id));
      return used;
    }
    this.checkMouth(stage);
    for (const id of players.keys())
      if (inputs[id]?.interact && !this.frozen(id) && this.interact(id, stage)) used.add(id);
    if (this.valve.t < 1) this.valve.t = Math.min(1, this.valve.t + dt / VALVE_TIME);
    this.updateRope(dt, stage, inputs);
    const agile = players[AGILITY];
    if (agile && !stage.respawns?.[AGILITY] && !stage.chasm?.fallen[AGILITY])
      updateShrink(this.size, dt, agile, {
        tunnels: [WIND_TEMPLE.zone],
        solids: stage.solids,
        onGrow: () => {
          this.effect('grow', agile, time);
          stage.sounds.magic?.();
        },
      });
    this.effects = this.effects.filter((effect) => time - effect.at < 1.2);
    this.updateProgress(stage);
    return used;
  }

  // A shrunk Agility that jumps into the clogged pipe mouth starts the cleaning.
  checkMouth(stage) {
    const agile = stage.players[AGILITY];
    if (!agile || this.unclogged || this.unclog.done || stage.respawns?.[AGILITY]) return;
    const { mouth } = WIND_TEMPLE;
    const over =
      Math.abs(centerX(agile) - centerX(mouth)) <= mouth.w / 2 &&
      feet(agile) >= mouth.y - 2 &&
      feet(agile) <= mouth.y + 10 &&
      !agile.grounded;
    if (!over || agile.vy <= 0) return;
    if (this.size.phase !== 'small') {
      stage.say(AGILITY, 'Zo pas ik er niet in. Eerst kleiner worden.', { cooldown: 5 });
      return;
    }
    this.entry = { t: 0 };
    Object.assign(agile, { vx: 0, vy: 0, x: centerX(mouth) - agile.w / 2, y: mouth.y - agile.h });
    stage.sounds.magic?.();
  }

  updateEntry(dt, stage) {
    const entry = this.entry;
    const before = entry.t;
    entry.t += dt;
    const agile = stage.players[AGILITY];
    const { mouth, hang } = WIND_TEMPLE;
    const passed = (mark) => before < mark && entry.t >= mark;
    if (passed(ENTRY.call)) {
      stage.talkQueue = [];
      stage.talk = null;
      stage.say(STRENGTH, 'Ik gooi een touw om je te helpen!');
    }
    // Agility slides down the riser and ends up hanging on the rope.
    const sink = Math.min(1, entry.t / ENTRY.hang);
    Object.assign(agile, {
      x: hang.x - agile.w / 2,
      y: mouth.y - agile.h + (hang.y - mouth.y) * sink * sink,
      vx: 0,
      vy: 0,
      grounded: false,
    });
    if (entry.t >= ENTRY.open) {
      this.entry = null;
      this.unclog.open();
    }
  }

  // Back out of the mouth: after a clean pipe the air bursts through and blows Agility up.
  climbOut(stage, done) {
    const agile = stage.players[AGILITY];
    const { mouth } = WIND_TEMPLE;
    Object.assign(agile, {
      x: centerX(mouth) - agile.w / 2,
      y: mouth.y - agile.h - 2,
      vx: 0,
      vy: 0,
      grounded: false,
    });
    if (done) this.breakThrough(stage);
  }

  // Agility is inside the pipe: no normal movement, drawn only while hanging in view.
  holds(id) {
    return id === AGILITY && (this.entry !== null || this.unclog.visible);
  }

  // The cleared pipe: air bursts out of every mask, then the valve's mask blows.
  breakThrough(stage) {
    this.unclogged = true;
    this.burstAt = stage.time;
    stage.sounds.stone?.(1);
    stage.sounds.magic?.();
    stage.talkQueue = [];
    stage.talk = null;
    stage.say(AGILITY, 'Woehoe! De lucht breekt erdoor!');
    stage.say(STRENGTH, 'Nu kan ik de wind sturen.');
  }

  updateRope(dt, stage, inputs) {
    const { rope } = this;
    const full = ROPE.down - ROPE.top;
    const short = ROPE.up - ROPE.top;
    if (rope.state === 'lowering') {
      rope.length = Math.min(full, rope.length + LOWER_SPEED * dt);
      if (rope.length >= full) rope.state = 'down';
    } else if (rope.state === 'raising') {
      rope.length = Math.max(short, rope.length - LOWER_SPEED * dt);
      if (rope.length <= short) rope.state = 'up';
    }
    if (rope.occupant === null) return;
    const climber = stage.players[rope.occupant];
    if (inputs[rope.occupant]?.jump && rope.length > full - 40) {
      this.dropRope(stage);
      return;
    }
    const hauler = stage.players.find(
      (player) =>
        player.id !== rope.occupant &&
        inputs[player.id]?.interactHeld &&
        !this.frozen(player.id) &&
        this.target(player) === 'lier',
    );
    if (hauler) {
      rope.idle = 0;
      rope.length = Math.max(short, rope.length - HAUL_SPEED * dt);
    } else if ((rope.idle += dt) >= HAUL_NUDGE)
      stage.say(rope.occupant, 'Trek maar!', { cooldown: 6 });
    this.holdOnRope(climber);
    if (feet(climber) <= BEAM.y + 2) {
      // At the top Strength steps onto the old beam beside the winch.
      rope.occupant = null;
      rope.state = 'up';
      climber.hanging = null;
      Object.assign(climber, {
        x: WIND_TEMPLE.lier.x + WIND_TEMPLE.lier.w + 4,
        y: BEAM.y - climber.h,
        vx: 0,
        vy: 0,
        grounded: true,
      });
      stage.sounds.stone?.(0.3);
    }
  }

  holdOnRope(player) {
    const grip = this.ropeGrip();
    Object.assign(player, {
      x: grip.x - player.w / 2,
      y: grip.y - 12,
      vx: 0,
      vy: 0,
      grounded: false,
      hanging: { grip, angle: 0 },
    });
  }

  dropRope(stage) {
    const id = this.rope.occupant;
    if (id === null) return;
    this.rope.occupant = null;
    const player = stage.players[id];
    if (player) player.hanging = null;
  }

  updateProgress(stage) {
    const [agile, strong] = stage.players;
    if (
      this.portalOpenAt === null &&
      agile &&
      strong &&
      standsOn(agile, LEDGE) &&
      standsOn(strong, LEDGE)
    ) {
      this.portalOpenAt = stage.time;
      stage.talkQueue = [];
      stage.talk = null;
      stage.say(AGILITY, 'We zijn er!');
      stage.say(STRENGTH, 'Goed teamwork!');
      stage.sounds.magic?.();
    }
    if (this.doneAt === null && this.entered.size === stage.players.length)
      this.doneAt = stage.time;
    if (agile && (standsOn(agile, WIND_TEMPLE.ledgeA) || standsOn(agile, WIND_TEMPLE.ledgeB)))
      stage.sayOnce('windHelp', [[AGILITY, 'Kun jij de wind hierheen sturen?']]);
  }

  // Before a player moves: currents lift a small Agility, a small player floats down slowly.
  applyWind(player, dt, stage) {
    const vent = this.activeVent;
    const current = vent === null ? null : WIND_TEMPLE.vents[vent];
    const inside = current && overlaps(player, current.current);
    if (player.id !== AGILITY || this.size.phase !== 'small') {
      if (inside && feet(player) < LAND.nearBank.y - 12)
        stage.sayOnce(`heavy${player.id}`, [[player.id, 'Ik ben te zwaar voor die wind.']]);
      return;
    }
    if (!inside) {
      if (this.inWind && !player.grounded && this.windVent !== vent)
        stage.say(AGILITY, 'Hé, de wind is weg!', { cooldown: 6 });
      this.inWind = false;
      if (!player.grounded) player.vy = Math.min(player.vy, FLOAT_FALL - GRAVITY * dt);
      return;
    }
    this.inWind = true;
    this.windVent = vent;
    const rising = feet(player) > current.current.y + 2;
    player.vy = (rising ? -LIFT_SPEED : 0) - GRAVITY * dt;
    player.grounded = false;
    if (current.push) Object.assign(player, { swingMomentum: current.push, swingControlTime: 0 });
  }

  fits(player, scale, stage) {
    const rect = { ...player };
    setPlayerScale(rect, scale);
    return !stage.solids.some((solid) => overlaps(rect, solid));
  }

  resetSize(player) {
    Object.assign(this.size, createShrinkState());
    this.inWind = false;
    if (player) {
      setPlayerScale(player, 1);
      delete player.sizeScale;
    }
  }
}
