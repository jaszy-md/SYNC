import { overlaps } from '../../core/physics/collision.js';
import {
  PLAYER_CROUCH_HEIGHT,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
} from '../../entities/player/playerConfig.js';
import { GATE, WORLD } from './gateLayout.js';
import { AGILITY, STRENGTH } from '../powers/ancientEnergy.js';

export const SHRINK_SCALE = 0.4;
export const RESIZE_TIME = 0.45;
export const BLOCK_TIME = 1.2;
export const OPEN_TIME = 1.8;
// Lenient co-op timing: a short release still counts, and both only need to overlap briefly.
export const HOLD_GRACE = 0.4;
export const SYNC_TIME = 0.45;
const WAIT_NUDGE = 1.2;
const AUTO_GROW_DELAY = 6;
const REACH = 30;

const ease = (t) => t * t * (3 - 2 * t);
const centerX = (rect) => rect.x + rect.w / 2;

export function sizedRect(player, scale) {
  const w = PLAYER_WIDTH * scale;
  const h = (player.crouched ? PLAYER_CROUCH_HEIGHT : PLAYER_HEIGHT) * scale;
  return { x: player.x + player.w / 2 - w / 2, y: player.y + player.h - h, w, h };
}

// Resize around the feet and horizontal center, so the ground position never changes.
export function setPlayerScale(player, scale) {
  Object.assign(player, sizedRect(player, scale), { sizeScale: scale });
}

export function inReach(player, object, reach = REACH) {
  return (
    Math.abs(player.x + player.w / 2 - centerX(object)) <= object.w / 2 + reach &&
    player.y + player.h >= object.y &&
    player.y <= object.y + object.h
  );
}

export const createShrinkState = () => ({
  phase: 'normal',
  t: 0,
  scale: 1,
  entered: false,
  outside: 0,
});

export function fitsAt(player, scale, solids) {
  const rect = sizedRect(player, scale);
  if (rect.x < 0 || rect.x + rect.w > WORLD.width) return false;
  return !solids.some((solid) => overlaps(rect, solid));
}

// Shared shrink rune behaviour: shrink, stay small through a narrow passage, then grow back
// automatically once fully out of it (or after a delay if it was never entered) and only
// where the full hitbox is free.
export function updateShrink(size, dt, player, { tunnels, solids, onGrow }) {
  if (size.phase === 'shrinking') {
    size.t = Math.min(1, size.t + dt / RESIZE_TIME);
    size.scale = 1 - (1 - SHRINK_SCALE) * ease(size.t);
    setPlayerScale(player, size.scale);
    if (size.t >= 1) size.phase = 'small';
    return;
  }
  if (size.phase === 'small') {
    const inside = tunnels.some(
      (tunnel) =>
        player.x < tunnel.x + tunnel.w &&
        player.x + player.w > tunnel.x &&
        player.y < tunnel.y + tunnel.h &&
        player.y + player.h > tunnel.y,
    );
    if (inside) size.entered = true;
    else if (!size.entered) size.outside += dt;
    if (!inside && (size.entered || size.outside >= AUTO_GROW_DELAY) && fitsAt(player, 1, solids)) {
      Object.assign(size, { phase: 'growing', t: 0 });
      onGrow?.();
    }
    return;
  }
  if (size.phase === 'growing') {
    const t = Math.min(1, size.t + dt / RESIZE_TIME);
    const scale = SHRINK_SCALE + (1 - SHRINK_SCALE) * ease(t);
    if (!fitsAt(player, scale, solids)) return;
    size.t = t;
    size.scale = scale;
    setPlayerScale(player, scale);
    if (t >= 1) {
      size.phase = 'normal';
      delete player.sizeScale;
    }
  }
}

// Secret task part 1 (optional diamond route) gameplay state. All positions and collisions come from GATE, never from images.
export class ForgottenGate {
  constructor() {
    this.block = { progress: 0, moving: false };
    this.door = { progress: 0, state: 'locked' };
    this.lever = { lastHeld: -Infinity, on: false, pull: 0 };
    this.lock = { lastHeld: -Infinity, on: false, turn: 0 };
    this.sync = 0;
    this.waiting = 0;
    this.size = createShrinkState();
    this.effects = [];
    this.completed = false;
    this.entered = new Set();
  }

  // After opening, the doorway holds a portal to the diamond maze.
  inPortal(player) {
    const { door } = GATE;
    const center = player.x + player.w / 2;
    return (
      this.door.state === 'open' &&
      center > door.x + 6 &&
      center < door.x + door.w - 6 &&
      player.y + player.h > door.y &&
      player.y < GATE.foundation.y + 1
    );
  }

  get blockMoved() {
    return this.block.progress >= 1;
  }

  get blockRect() {
    const { x } = GATE.block;
    return { ...GATE.block, x: x + (GATE.blockTarget - x) * ease(this.block.progress) };
  }

  get doorRect() {
    const { door } = GATE;
    return { ...door, h: door.h * (1 - ease(this.door.progress)) };
  }

  get solids() {
    const door = this.doorRect;
    // Pillars and lintel are facade decoration behind the players; the door is the barrier.
    return [GATE.ground, GATE.foundation, this.blockRect, ...(door.h > 0.5 ? [door] : [])];
  }

  runeFor(player) {
    if (this.blockMoved && inReach(player, GATE.rune)) return GATE.rune;
    if (inReach(player, GATE.returnRune)) return GATE.returnRune;
    return null;
  }

  // The object a player would use now, for interaction hints and presses.
  target(player) {
    if (!player.grounded || this.entered.has(player.id)) return null;
    if (this.inPortal(player)) return 'portal';
    if (!this.blockMoved && !this.block.moving && inReach(player, this.blockRect, 16))
      return 'block';
    if (this.runeFor(player)) return 'rune';
    if (this.door.state === 'locked' && inReach(player, GATE.lever)) return 'lever';
    if (this.door.state === 'locked' && inReach(player, GATE.lock)) return 'lock';
    return null;
  }

  // Where the tip of that object hangs. The block is solid, so there it can sit right above it.
  tipSpot(player, target) {
    const block = this.blockRect;
    if (target === 'block') return { at: { x: centerX(block), y: block.y - 7 } };
    if (target === 'rune') return { object: this.runeFor(player) };
    return { object: { portal: GATE.door, lever: GATE.lever, lock: GATE.lock }[target] };
  }

  canUse(id, target) {
    if (target === 'block' || target === 'lever') return id === STRENGTH;
    if (target === 'rune') return id === AGILITY && ['normal', 'small'].includes(this.size.phase);
    if (target === 'portal') return true;
    return target === 'lock' && id === AGILITY;
  }

  // Players that are part of an animation receive no movement input.
  frozen(id) {
    return (
      this.entered.has(id) ||
      (id === STRENGTH && this.block.moving) ||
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
    if (target === 'portal') {
      this.entered.add(id);
      this.effect('shrink', player, stage.time);
      stage.sounds.magic?.();
      if (this.entered.size < stage.players.length)
        stage.say(id, 'Kom je ook? Ik wacht in het portaal!', { cooldown: 6 });
      return true;
    }
    if (target === 'block') {
      if (id !== STRENGTH) {
        stage.say(AGILITY, 'Oei, te zwaar voor mij.', { cooldown: 5 });
        return true;
      }
      this.block.moving = true;
      player.facing = 1;
      stage.sounds.stone?.(BLOCK_TIME);
      return true;
    }
    if (target === 'rune') {
      if (id !== AGILITY) {
        stage.say(STRENGTH, 'Het symbool reageert niet op mijn kracht.', { cooldown: 5 });
        return true;
      }
      if (this.size.phase === 'small') {
        // Same rune again: grow back early wherever there is room.
        if (!this.fits(player, 1)) return false;
        Object.assign(this.size, { phase: 'growing', t: 0 });
        this.effect('grow', player, stage.time);
        stage.sounds.magic?.();
        return true;
      }
      if (this.size.phase !== 'normal') return false;
      Object.assign(this.size, { phase: 'shrinking', t: 0, entered: false, outside: 0 });
      this.effect('shrink', player, stage.time);
      stage.sounds.magic?.();
      return true;
    }
    if (target === 'lever' && id !== STRENGTH) {
      stage.say(AGILITY, 'Deze hendel is te zwaar voor mij...', { cooldown: 5 });
      return true;
    }
    return false;
  }

  update(dt, stage, inputs) {
    const { players, time } = stage;
    for (const id of players.keys())
      if (inputs[id]?.interact && !this.frozen(id)) this.interact(id, stage);
    if (this.block.moving) {
      this.block.progress = Math.min(1, this.block.progress + dt / BLOCK_TIME);
      const block = this.blockRect;
      // The strong player drags the block; anyone in its path is moved along, never overlapped.
      for (const player of players)
        if (overlaps(player, block) && centerX(player) < centerX(block))
          player.x = Math.max(0, block.x - player.w);
      if (this.blockMoved) this.block.moving = false;
    }
    this.updateMechanisms(dt, stage, inputs);
    if (this.door.state === 'opening') {
      this.door.progress = Math.min(1, this.door.progress + dt / OPEN_TIME);
      if (this.door.progress >= 1) {
        this.door.state = 'open';
        this.openedAt = stage.time;
        stage.say(AGILITY, 'Het is gelukt!');
        stage.say(STRENGTH, 'Goed teamwork!');
      }
    }
    const agile = players[AGILITY];
    if (agile && !stage.respawns?.[AGILITY]) this.updateSize(dt, agile, stage);
    this.effects = this.effects.filter((effect) => time - effect.at < 1.2);
    this.discover(stage);
  }

  updateMechanisms(dt, stage, inputs) {
    const { players, time } = stage;
    const holding = (id, target) =>
      players[id] &&
      inputs[id]?.interactHeld &&
      !this.frozen(id) &&
      this.target(players[id]) === target;
    if (this.door.state === 'locked') {
      if (holding(STRENGTH, 'lever')) this.lever.lastHeld = time;
      if (holding(AGILITY, 'lock')) this.lock.lastHeld = time;
    }
    this.lever.on = this.door.state !== 'locked' || time - this.lever.lastHeld <= HOLD_GRACE;
    this.lock.on = this.door.state !== 'locked' || time - this.lock.lastHeld <= HOLD_GRACE;
    const approach = (value, target, speed) =>
      value + Math.max(-dt * speed, Math.min(dt * speed, target - value));
    this.lever.pull = approach(this.lever.pull, this.lever.on ? 1 : 0, 4);
    this.lock.turn = approach(this.lock.turn, this.lock.on ? 1 : 0, 4);
    if (this.door.state !== 'locked') return;
    if (this.lever.on && this.lock.on) {
      this.sync += dt;
      this.waiting = 0;
      if (this.sync >= SYNC_TIME) {
        this.door.state = 'opening';
        this.completed = true;
        stage.progress.secretPart1 = true;
        // Success must read immediately: drop any pending hints before the celebration lines.
        stage.talkQueue = [];
        stage.talk = null;
        stage.sounds.stone?.(OPEN_TIME);
      }
      return;
    }
    this.sync = Math.max(0, this.sync - dt * 2);
    if (this.lever.on !== this.lock.on) {
      this.waiting += dt;
      if (this.waiting >= WAIT_NUDGE) {
        const id = this.lever.on ? STRENGTH : AGILITY;
        stage.say(id, 'Nu jij! We moeten tegelijk vasthouden!', { cooldown: 6 });
      }
    } else this.waiting = 0;
  }

  updateSize(dt, player, stage) {
    updateShrink(this.size, dt, player, {
      tunnels: [GATE.tunnel],
      solids: this.solids,
      onGrow: () => {
        this.effect('grow', player, stage.time);
        stage.sounds.magic?.();
      },
    });
  }

  // Only grow where the full hitbox is free, so the player can never clip into stone.
  fits(player, scale) {
    return fitsAt(player, scale, this.solids);
  }

  resetSize(player) {
    Object.assign(this.size, { phase: 'normal', t: 0, scale: 1, entered: false, outside: 0 });
    if (player) {
      setPlayerScale(player, 1);
      delete player.sizeScale;
    }
  }

  discover(stage) {
    const agile = stage.players[AGILITY];
    if (!agile) return;
    if (this.door.state === 'locked' && inReach(agile, GATE.lock, 70))
      stage.sayOnce('mechanism', [
        [AGILITY, 'Ik heb hier een mechanisme gevonden!'],
        [STRENGTH, 'Hier zit ook een hendel!'],
        [AGILITY, 'We moeten ze tegelijk activeren!'],
      ]);
  }
}
