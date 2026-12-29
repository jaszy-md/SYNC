import { overlaps } from '../../../core/physics/collision.js';
import { LAND, WIND_TEMPLE } from '../stage02Layout.js';
import { AGILITY, STRENGTH } from '../../../shared/powers/ancientEnergy.js';
import {
  createShrinkState,
  inReach,
  setPlayerScale,
  updateShrink,
} from '../../../shared/gate/forgottenGate.js';
import { UnclogTask } from './unclogTask.js';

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

// Task 02 – De Windtempel. Two independent pipes: the right one comes out of the facility
// wall and always blows; the left one rises out of the ground and is clogged. Both unclog it
// together (Agility jumps small into the mouth, hangs on Strength's rope and cleans the pipe
// from the inside in its own window). The currents lift only a shrunk Agility: left up to the
// stepping stone, right up to the temple ledge. At the top Agility lowers a rope and hauls
// Strength up; together they open the Stage 3 portal.
export class WindTemple {
  constructor() {
    this.unclog = new UnclogTask();
    this.unclogged = false;
    this.burstAt = null;
    this.entry = null;
    this.size = createShrinkState();
    this.rope = { length: ROPE.up - ROPE.top, state: 'up', occupant: null, idle: 0 };
    this.portalOpenAt = null;
    this.entered = new Set();
    this.doneAt = null;
    this.effects = [];
    this.inWind = false;
  }

  static solids() {
    const { ledgeB, ledge, beam } = WIND_TEMPLE;
    return [ledgeB, ledge, beam];
  }

  // Whether a vent blows now: the wall pipe always, the ground pipe once it is clean.
  blows(index) {
    if (!WIND_TEMPLE.vents[index].clogged) return true;
    if (!this.unclogged) return false;
    return this.burstAt === null || this.age - this.burstAt >= BURST_TIME * 0.4;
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
    if (inReach(player, WIND_TEMPLE.rune, 10) && standsOn(player, LAND.nearBank)) return 'rune';
    return null;
  }

  targetRect(target) {
    if (target === 'rope') return { x: ROPE.x, y: LAND.nearBank.y, w: 0, h: 0 };
    return WIND_TEMPLE[target];
  }

  canUse(id, target) {
    if (target === 'rope') return id === STRENGTH;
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
    this.checkMouth(stage, inputs);
    for (const id of players.keys())
      if (inputs[id]?.interact && !this.frozen(id) && this.interact(id, stage)) used.add(id);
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

  // Agility enters the clogged pipe by crouching on the mouth (or dropping into it), only small.
  checkMouth(stage, inputs = []) {
    const agile = stage.players[AGILITY];
    if (!agile || this.unclogged || this.unclog.done || stage.respawns?.[AGILITY]) return;
    if (['shrinking', 'growing'].includes(this.size.phase)) return;
    const { mouth } = WIND_TEMPLE;
    const above = Math.abs(centerX(agile) - centerX(mouth)) <= mouth.w / 2 + 10;
    const crouching = agile.grounded && inputs[AGILITY]?.crouch && above;
    const dropping =
      above &&
      !agile.grounded &&
      agile.vy > 0 &&
      feet(agile) >= mouth.y - 2 &&
      feet(agile) <= mouth.y + 10;
    if (!crouching && !dropping) return;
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

  // The cleared pipe: dust and leaves burst out of the mouth, then it blows.
  breakThrough(stage) {
    this.unclogged = true;
    this.burstAt = stage.time;
    stage.sounds.stone?.(1);
    stage.sounds.magic?.();
    stage.talkQueue = [];
    stage.talk = null;
    stage.say(AGILITY, 'Woehoe! De lucht breekt erdoor!');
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
  }

  // Before a player moves: currents lift a small Agility, a small player floats down slowly.
  applyWind(player, dt, stage) {
    const vent = WIND_TEMPLE.vents.findIndex(
      (item, i) => this.blows(i) && overlaps(player, item.current),
    );
    const current = vent < 0 ? null : WIND_TEMPLE.vents[vent].current;
    if (player.id !== AGILITY || this.size.phase !== 'small') {
      if (current && feet(player) < LAND.nearBank.y - 12)
        stage.sayOnce(`heavy${player.id}`, [[player.id, 'Ik ben te zwaar voor die wind.']]);
      return;
    }
    if (!current) {
      this.inWind = false;
      if (!player.grounded) player.vy = Math.min(player.vy, FLOAT_FALL - GRAVITY * dt);
      return;
    }
    this.inWind = true;
    const rising = feet(player) > current.y + 2;
    player.vy = (rising ? -LIFT_SPEED : 0) - GRAVITY * dt;
    player.grounded = false;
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
