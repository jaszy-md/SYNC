import { gauntletInstruction, shootInstruction } from '../../../core/input.js';
import { giveItem, itemOwner, removeItem } from '../../../core/inventory.js';
import { PortalOpening } from '../../../shared/portal/portalOpening.js';
import { inReach } from '../../../shared/gate/forgottenGate.js';
import { gateSounds } from '../../../shared/gate/gateAudio.js';
import { rect } from '../foundationLayout.js';
import { destinationFor } from '../stage03Transitions.js';
import { GauntletBeam } from './gauntletBeam.js';
import { GemChest } from './gemChest.js';
import { GemTraps } from './gemTraps.js';
import { MummyBoss } from './mummyBoss.js';
import { Pots } from './pots.js';
import { GEMS, RiddleWall } from './riddle.js';
import { SAW_BAR, SawBar } from './sawBar.js';
import { DROP, Summit } from './summit.js';
import { STAFF_ITEM, TombStaff } from './tombStaff.js';
import {
  CHAMBER as C,
  ENTRY,
  GALLERY as G,
  LEFT,
  RIGHT,
  SUMMIT as U,
  TERRACE as T,
  slab,
} from './tombLayout.js';

export const PASSAGE = { enter: 0.55, pan: 1.7, leave: 0.6 };
export const SAW_HITS = 3;
export const GAUNTLET_ITEM = 'relic-gauntlet';
const CAMERAS = { gallery: G.camera, chamber: C.camera, terrace: T.camera, summit: U.camera };
const CRACK_TIME = 0.7;
const RESCUE_DELAY = 1.2;
export const LEAVE_TIME = 1.5;
// Seconds without progress, or shots that bounce off, before Mica starts to glow.
const STUCK_TIME = 25,
  STUCK_SHOTS = 12;
const ease = (t) => t * t * (3 - 2 * t);
const inFrontOf = (p, door, floor) =>
  p.grounded &&
  Math.abs(p.y + p.h - floor) < 3 &&
  p.x + p.w / 2 >= door.x - 12 &&
  p.x + p.w / 2 <= door.x + door.w + 12;
const above = (p, r) => p.x + p.w / 2 > r.x && p.x + p.w / 2 < r.x + r.w;

// Everything above the Anubis room: the staff gallery, the hidden chamber, the terrace and
// the top of the pyramid.
// `area` stays null until the players use the upper door, so the older rooms are untouched.
export class HiddenTomb {
  area = null;
  passage = null;
  stairs = 0;
  saw = { hits: 0, brokenAt: null, hitAt: -Infinity };
  crack = 0;
  fallen = false;
  // After a fall by one player: when the partner starts to come after them.
  rescue = null;
  progressKey = '';
  progressAt = 0;
  retries = 0;
  boss = new MummyBoss();
  traps = new GemTraps();
  pots = new Pots();
  bar = new SawBar({ ...T.groove, floor: T.floor, speed: 95 });
  summit = new Summit();
  gauntlet = null;
  beam = new GauntletBeam();
  // When the players fell from the top without all three gems, and the way out they take then.
  droppedAt = null;
  leaving = null;
  dim = 1;
  constructor(session, random) {
    // A new attempt starts from nothing: the staff is back on its pedestal and the diamond of
    // this stage has to be earned again. The diamonds of Stage 1 and 2 stay.
    removeItem(session, STAFF_ITEM);
    removeItem(session, GAUNTLET_ITEM);
    session.gems.gold = false;
    this.session = session;
    this.wall = new RiddleWall(random);
    this.chest = new GemChest(this.wall);
    this.staff = new TombStaff(session);
  }
  get active() {
    return this.area !== null || this.passage !== null;
  }
  get floor() {
    return { gallery: G.floor, chamber: C.floor, terrace: T.floor, summit: U.floor }[this.area];
  }
  get gauntletOwner() {
    return itemOwner(this.session, GAUNTLET_ITEM);
  }
  get finale() {
    return this.summit.finale;
  }
  get shake() {
    return this.summit.shake || this.traps.shake;
  }
  get playerOpacity() {
    const p = this.passage;
    if (this.leaving) return Math.max(0, 1 - this.leaving.t / PASSAGE.enter);
    if (!p) return 1;
    if (p.t < PASSAGE.enter) return 1 - p.t / PASSAGE.enter;
    return Math.max(0, Math.min(1, (p.t - PASSAGE.enter - PASSAGE.pan) / PASSAGE.leave));
  }
  get solids() {
    if (this.area === null) return [];
    if (this.area === 'summit') {
      const x = U.altar.x + U.altar.w / 2 - U.width / 2;
      return [
        rect(x, U.floor, U.width, 24),
        rect(x - 20, U.floor - 400, 24, 400),
        rect(x + U.width - 4, U.floor - 400, 24, 400),
      ];
    }
    const walls = [rect(LEFT - 20, 100, 20, 1900), rect(RIGHT, 100, 20, 1900)];
    if (this.area === 'terrace') return [slab(T.floor), ...walls];
    const w = G.weakFloor,
      left = LEFT - 20;
    const floor = this.fallen
      ? [rect(left, w.y, w.x - left, w.h), rect(w.x + w.w, w.y, RIGHT + 20 - w.x - w.w, w.h)]
      : [slab(G.floor)];
    return [
      ...floor,
      ...walls,
      G.sawWall,
      ...(this.saw.brokenAt === null ? [G.sawCore] : []),
      ...this.steps,
      ...(this.stairs === 1 ? [G.landing] : []),
      ...(this.fallen ? [slab(C.floor), ...C.ledges] : []),
    ];
  }
  // Grow out of the wall like the steps in the Anubis room.
  get steps() {
    return G.steps.flatMap((step, i) => {
      const w = step.w * Math.max(0, Math.min(1, this.stairs * 1.6 - i * 0.2));
      return w > 0 ? [{ ...step, x: step.x + step.w - w, w }] : [];
    });
  }
  // Mica stays silent until asked, but glows when the players seem stuck.
  updateAttention(s) {
    const { boss, chest, saw } = this;
    const key = [
      ...[this.area, this.staff.owner, saw.hits, this.fallen, boss.lid === 1],
      ...[boss.health, boss.stompAt, chest.state, this.gauntletOwner, ...this.wall.lit],
      ...[this.droppedAt, ...this.wall.out],
      ...[this.bar.hits, this.bar.turns > 3],
    ].join();
    if (key === this.progressKey) return;
    this.progressKey = key;
    this.progressAt = s.time;
  }
  needsHint(s) {
    if (this.area === null || this.passage || this.finale || this.leaving) return false;
    return s.time - this.progressAt > STUCK_TIME || this.boss.blocked >= STUCK_SHOTS;
  }
  hintGiven(s) {
    this.progressAt = s.time;
    this.boss.blocked = 0;
  }
  // Traps may turn the controls around; nothing else touches them.
  adjustInputs(s, inputs) {
    return this.traps.inputs(this.rescueInputs(s, inputs));
  }
  // As at the chasm in Stage 2: the partner of a player who fell walks after them.
  rescueInputs(s, inputs) {
    if (!this.rescue || this.area !== 'gallery' || s.time < this.rescue.at) return inputs;
    return inputs.map((input, id) => {
      const p = s.players[id];
      if (id !== this.rescue.partner || p.y + p.h > G.floor + 2) return input;
      const w = G.weakFloor,
        gap = w.x + w.w / 2 - (p.x + p.w / 2);
      return {
        ...input,
        move: Math.abs(gap) < 20 ? 0 : Math.sign(gap),
        jump: false,
        crouch: false,
        interact: false,
        interactHeld: false,
        gauntletHeld: false,
        shoot: false,
      };
    });
  }
  travel(s, area, door, floor, camera) {
    this.passage = { t: 0, area, door, floor, from: s.camera.y, to: camera, moved: false };
    s.tether.reset();
    s.respawnView = null;
    s.players.forEach((p) => Object.assign(p, { vx: 0, vy: 0 }));
    gateSounds.stone(0.5);
  }
  updatePassage(dt, s) {
    const p = this.passage;
    p.t += dt;
    const pan = Math.max(0, Math.min(1, (p.t - PASSAGE.enter) / PASSAGE.pan));
    const progress = s.motion?.matches ? Number(pan >= 0.5) : ease(pan);
    s.camera.y = p.from + (p.to - p.from) * progress;
    s.camera.velocityY = 0;
    this.dim += ((p.area === 'summit' ? 0 : 1) - this.dim) * progress;
    if (!p.moved && p.t >= PASSAGE.enter) {
      p.moved = true;
      this.arrive(s, p.area, p.door.x + p.door.w / 2, p.floor);
    }
    if (p.t >= PASSAGE.enter + PASSAGE.pan + PASSAGE.leave) this.passage = null;
  }
  arrive(s, area, center, floor) {
    this.area = area;
    s.players.forEach((p, id) =>
      Object.assign(p, {
        x: center - p.w / 2 + (id ? 21 : -21),
        y: floor - p.h,
        vx: 0,
        vy: 0,
        swingMomentum: 0,
        grounded: true,
        facing: id ? 1 : -1,
      }),
    );
    s.checkpoints = s.players.map((p) => ({ x: p.x, y: floor }));
    s.solids = this.solids;
    s.capturePreviousFrame();
  }
  // The whole top comes down with them; the altar lands on the statue below.
  drop(s, fallen) {
    const k = fallen / DROP;
    s.players.forEach((p) => Object.assign(p, { y: U.floor + fallen - p.h, grounded: k === 1 }));
    s.camera.y = U.camera + (T.camera - U.camera) * k;
    s.camera.velocityY = 0;
    this.dim = k;
    if (k < 1) return;
    this.summit.finale = null;
    this.area = 'terrace';
    this.droppedAt = s.time;
    s.checkpoints = s.players.map((p) => ({ x: p.x, y: T.floor }));
    s.solids = this.solids;
    s.say(0, 'Au! Kijk, achter het beeld zat een deur.');
    gateSounds.stone(1.2);
  }
  // Runs before the players move. Returns true while it has taken over this step.
  begin(dt, s, inputs) {
    if (this.passage) {
      this.updatePassage(dt, s);
      return true;
    }
    if (this.leaving) {
      this.leaving.t = s.exitAnimation.t = this.leaving.t + dt;
      if (this.leaving.t >= LEAVE_TIME) s.complete = true;
      return true;
    }
    if (this.finale) {
      this.summit.advance(dt, s);
      return true;
    }
    // The world waits while the players read the note.
    if (this.pots.open) {
      if (inputs.some((a) => a.interact || a.shoot || a.jump)) this.pots.close(s);
      return true;
    }
    if (this.area === null) {
      if (
        s.scene !== 'interior' ||
        !s.scales?.done ||
        s.scales.gateProgress < 1 ||
        s.respawns.some((r) => r?.active) ||
        !s.players.every((p) => inFrontOf(p, ENTRY, ENTRY.y + ENTRY.h)) ||
        !inputs.some((a) => a.interact)
      )
        return false;
      s.scales.upperDoorActivated = true;
      this.travel(s, 'gallery', G.door, G.floor, G.camera);
      return true;
    }
    const door = this.door;
    if (
      door &&
      !s.respawns.some((r) => r?.active) &&
      s.players.every((p) => inFrontOf(p, door.rect, door.floor)) &&
      inputs.some((a) => a.interact)
    ) {
      const { area, to } = door;
      if (area === 'level2') {
        this.leave(s);
        return true;
      }
      this.travel(s, area, to, area === 'summit' ? U.floor : T.floor, CAMERAS[area]);
      return true;
    }
    return false;
  }
  leave(s) {
    this.leaving = { t: 0 };
    s.destination = destinationFor('regular', s.session, s.routes);
    s.exitAnimation = { t: 0, duration: LEAVE_TIME };
    s.talk = null;
    gateSounds.stone(0.5);
  }
  // Both items as after a full playthrough; an item that is already carried stays there.
  giveItems() {
    if (this.staff.owner === null) this.staff.take(1);
    if (this.gauntletOwner === null) giveItem(this.session, 1 - this.staff.owner, GAUNTLET_ITEM);
  }
  // The hidden chamber and the open top have their own light.
  get brightness() {
    return ['chamber', 'summit'].includes(this.area) ? 0 : 1;
  }
  // The door that can be used now.
  get door() {
    if (this.area === 'gallery' && this.stairs === 1)
      return { rect: G.upperDoor, floor: G.landing.y, area: 'terrace', to: T.doors.left };
    if (this.area === 'chamber' && this.chest.solved && this.chest.t > 1.4)
      return { rect: C.exit, floor: C.floor, area: 'terrace', to: T.doors.chamber };
    if (this.droppedAt !== null) return { rect: T.doors.level2, floor: T.floor, area: 'level2' };
    if (this.area === 'terrace')
      return { rect: T.doors.top, floor: T.floor, area: 'summit', to: U.hatch };
    return null;
  }
  // Runs after the players have moved.
  update(dt, s, inputs) {
    this.updateBeam(dt, s, inputs);
    if (this.area === 'gallery') this.updateGallery(dt, s, inputs);
    else if (this.area === 'chamber') this.updateChamber(dt, s, inputs);
    else if (this.area === 'terrace') this.updateTerrace(dt, s);
    else if (this.area === 'summit') this.summit.update(s, inputs);
    if (this.passage || this.finale) return;
    const { note } = this.pots;
    if (
      note?.area === this.area &&
      s.players.some((p) => inputs[p.id]?.interact && inReach(p, note, 18))
    )
      this.pots.show(s);
    this.updateAttention(s);
    this.staff.update(dt, s, inputs, {
      targets: this.targets(s),
      blockers: this.blockers,
      breakables: this.pots.standing(this.area),
      onBreak: (pot) => {
        this.pots.break(pot, s, this.staff.owner);
        // During an attack a pot never saves the mummy or a scarab.
        return !this.boss.fighting && !this.traps.active;
      },
    });
    const goal = CAMERAS[this.area];
    const follow = 1 - Math.exp(-dt * 5);
    s.camera.y += (goal - s.camera.y) * follow;
    s.camera.velocityY = 0;
    this.dim += (this.brightness - this.dim) * follow;
  }
  updateBeam(dt, s, inputs) {
    const holder = s.players[this.gauntletOwner],
      lifting = this.canLift && this.wall.near(holder) !== null;
    const held = !!inputs[holder?.id]?.gauntletHeld && !s.respawns[holder.id]?.active && !lifting;
    this.beam.update(dt, s, holder, held, {
      pots: [...this.pots.standing(this.area), ...(this.traps.swarm?.alive ?? [])],
      bar: this.area === 'terrace' ? this.bar : this.traps.bar,
      onBreak: (hit) => {
        const { swarm } = this.traps;
        if (swarm?.all.includes(hit)) swarm.squash(hit, s.time);
        else this.pots.break(hit, s, holder.id);
      },
    });
  }
  get canLift() {
    return this.area === 'chamber' && this.gauntletOwner !== null && this.chest.state === 'open';
  }
  // Everything the staff aims at, with what a hit does.
  targets(s) {
    const bar = (b) =>
      b && b.brokenAt === null ? [{ ...b.target, hit: () => b.hit(s.time) }] : [];
    if (this.area === 'terrace') return bar(this.bar);
    if (this.area === 'chamber') {
      if (!this.boss.gone)
        return this.boss.targets.map((r) => ({ ...r, hit: () => this.boss.hit(s.time) }));
      if (this.traps.active) {
        const { swarm } = this.traps;
        const scarabs = swarm?.alive ?? [];
        return [
          ...bar(this.traps.bar),
          ...scarabs.map((b) => ({ ...b, hit: () => swarm.squash(b, s.time) })),
        ];
      }
      if (this.chest.state !== 'open') return [];
      return this.wall.targets.map((plate) => ({
        ...plate,
        hit: () => {
          this.wall.light(plate);
          gateSounds.magic();
        },
      }));
    }
    if (this.area !== 'gallery' || this.saw.brokenAt !== null) return [];
    const { x, y, r } = G.saw;
    return [{ ...rect(x - r, y - r, r * 2, r * 2), hit: () => this.hitSaw(s) }];
  }
  get blockers() {
    return this.area === 'gallery' ? [slab(G.floor), G.sawWall] : [slab(this.floor)];
  }
  hitSaw(s) {
    this.saw.hits++;
    this.saw.hitAt = s.time;
    gateSounds.stone(0.15);
    if (this.saw.hits < SAW_HITS) return;
    this.saw.brokenAt = s.time;
    gateSounds.stone(0.8);
  }
  updateGallery(dt, s, inputs) {
    const { staff } = this;
    if (staff.owner === null) {
      const finder = s.players.find((p) => inputs[p.id]?.interact && inReach(p, G.staff, 18));
      if (finder) {
        staff.take(finder.id);
        this.stairsAt = s.time;
        s.say(finder.id, shootInstruction(finder.inputMethod));
        gateSounds.treasure();
      }
    } else if (this.stairs < 1) {
      if (this.stairs === 0) gateSounds.stone(1);
      this.stairs = Math.min(1, this.stairs + dt / 1.1);
    }
    if (this.saw.brokenAt === null)
      for (const p of s.players) {
        const { x, y, r } = G.saw;
        const dx = x - Math.max(p.x, Math.min(x, p.x + p.w)),
          dy = y - Math.max(p.y, Math.min(y, p.y + p.h));
        if (Math.hypot(dx, dy) < r - 4) this.hurt(p.id, s, x);
      }
    if (this.fallen) {
      if (s.players.every((p) => p.grounded && p.y + p.h > C.floor - 140)) {
        this.area = 'chamber';
        this.rescue = null;
        s.checkpoints = C.spawn.map((x) => ({ x, y: C.floor }));
      }
      return;
    }
    const onWeak = s.players.map(
      (p) => p.grounded && p.y + p.h > G.floor - 3 && above(p, G.weakFloor),
    );
    // Once it cracks it gives way, also under one player and also after a jump.
    if (!onWeak.some(Boolean) && this.crack === 0) return;
    if (this.crack === 0) gateSounds.stone(CRACK_TIME);
    this.crack = Math.min(1, this.crack + dt / CRACK_TIME);
    if (this.crack < 1) return;
    this.fallen = true;
    this.fallenAt = s.time;
    gateSounds.stone(1.2);
    const w = G.weakFloor;
    const falling = s.players.filter((p) => above(p, w) && p.y + p.h <= G.floor + 3);
    for (const p of falling) {
      // Clear of both edges, so nobody keeps hanging on the remaining floor.
      p.x = Math.max(w.x + 1, Math.min(w.x + w.w - p.w - 1, p.x));
      p.grounded = false;
    }
    if (falling.length !== 1) return;
    const partner = 1 - falling[0].id;
    s.saySequence([
      [falling[0].id, 'Aaahh!'],
      [partner, 'Ik kom je helpen!'],
    ]);
    s.talkUntil = s.time + 1;
    this.rescue = { partner, at: s.time + RESCUE_DELAY };
  }
  updateChamber(dt, s, inputs) {
    if (!s.respawns.some((r) => r?.active))
      this.boss.update(dt, s, {
        staffOwner: this.staff.owner,
        hurt: (id, from) => this.hurt(id, s, from),
      });
    if (!this.boss.gone) return;
    if (this.gauntletOwner === null) {
      this.updateGauntlet(s, inputs);
      return;
    }
    this.chest.appear();
    const holder = this.gauntletOwner;
    if (this.chest.state === 'open') {
      if (this.wall.update(dt, s.players[holder], inputs[holder]?.gauntletHeld))
        gateSounds.stone(0.7);
    } else this.wall.update(dt, null, false);
    this.traps.update(dt, s, (id, from) => this.hurt(id, s, from));
    this.chest.update(dt, s, inputs, {
      busy: this.traps.active,
      onRight: (gem) => s.collectDiamond(gem),
      onWrong: (gem) => this.traps.start(gem),
      onAlone: (id) => s.say(id, 'Kom erbij, we kiezen samen!'),
    });
  }
  // The mummy leaves his glove behind for the player without the staff.
  updateGauntlet(s, inputs) {
    this.gauntlet ??= rect(Math.max(800, Math.min(1840, this.boss.x)) - 17, C.floor - 34, 34, 34);
    const user = s.players.find((p) => inputs[p.id]?.interact && inReach(p, this.gauntlet, 18));
    if (!user) return;
    if (user.id === this.staff.owner) {
      s.say(user.id, 'Ik heb de staf al. Pak jij de handschoen!');
      return;
    }
    giveItem(this.session, user.id, GAUNTLET_ITEM);
    s.say(user.id, gauntletInstruction(user.inputMethod));
    gateSounds.treasure();
  }
  updateTerrace(dt, s) {
    this.bar.update(dt);
    for (const p of s.players) if (this.bar.touches(p)) this.hurt(p.id, s, this.bar.x);
  }
  // Damage up here never sends anyone back to the start of the pyramid.
  hurt(id, s, from) {
    const h = s.health[id],
      p = s.players[id];
    if (h.invulnerable > 0 || s.respawns[id]?.active) return false;
    h.value--;
    h.invulnerable = 1.6;
    gateSounds.stone(0.2);
    if (h.value <= 0) {
      this.retry(s);
      return true;
    }
    const away = Math.sign(p.x + p.w / 2 - from) || 1;
    Object.assign(p, {
      vy: -260,
      grounded: false,
      swingMomentum: away * 260,
      swingControlTime: 0.18,
    });
    return false;
  }
  retry(s) {
    this.retries++;
    s.health.forEach((h) => Object.assign(h, { value: h.max, invulnerable: 2 }));
    s.players.forEach((p, id) => {
      const cp = s.checkpoints[id];
      Object.assign(p, {
        x: cp.x,
        y: cp.y - p.h,
        vx: 0,
        vy: 0,
        swingMomentum: 0,
        grounded: true,
      });
      s.respawns[id] = new PortalOpening({ local: true });
    });
    this.staff.shots = [];
    this.traps.stop();
    if (this.area === 'chamber' && !this.boss.gone) this.boss.restart();
    s.capturePreviousFrame();
  }
  interactionTargets() {
    if (this.passage || this.finale || this.leaving || this.pots.open) return [];
    const { note } = this.pots;
    return [...(note?.area === this.area ? [note] : []), ...this.roomTargets()];
  }
  roomTargets() {
    if (this.area === 'gallery' && this.staff.owner === null) return [G.staff];
    if (this.area === 'summit') return [U.altar];
    if (this.area === 'chamber' && this.gauntlet && this.gauntletOwner === null)
      return [this.gauntlet];
    if (this.area === 'chamber' && this.chest.state === 'open' && this.chest.spread === 1) {
      this.gemTargets ??= C.gems.map((_, i) => this.chest.gemRect(i));
      this.holdTargets ??= C.plates.map((r) => rect(r.x, 1800, r.w, 10));
      return [...this.gemTargets, ...this.holdTargets.filter((_, i) => this.canHold(i))];
    }
    return this.door ? [this.door.rect] : [];
  }
  // Under a hanging stone the hint shows the button of the gauntlet.
  binding(target, binding) {
    return this.holdTargets?.includes(target)
      ? { ...binding, label: binding.gauntletLabel ?? (this.gauntletOwner ? 'Ctrl' : 'Q') }
      : binding;
  }
  canHold(i) {
    return C.plates[i].stone && !this.wall.freed?.[i] && this.wall.holding !== i;
  }
  canUse(p, target) {
    const gem = this.gemTargets?.indexOf(target) ?? -1;
    if (gem >= 0) return this.chest.near(p) === gem;
    const plate = this.holdTargets?.indexOf(target) ?? -1;
    if (plate >= 0) return p.id === this.gauntletOwner && this.wall.near(p) === plate;
    if (target === U.altar) return this.summit.near(p);
    if (target === this.gauntlet) return p.id !== this.staff.owner && inReach(p, target, 18);
    return this.door?.rect === target
      ? inFrontOf(p, target, this.door.floor)
      : inReach(p, target, 18);
  }
  hint() {
    if (this.droppedAt !== null)
      return 'Zonder alle drie de diamanten gaat de weg verder door de deur naar Level 2.';
    if (this.area === 'terrace')
      return 'Rechts is de laatste deur naar de top. Spring over de zaagrol of schiet hem stuk.';
    if (this.area === 'summit')
      return 'Ga samen bij het altaar staan en leg jullie diamanten erin.';
    if (this.area === 'gallery') {
      if (this.staff.owner === null) return 'Er glanst iets op het voetstuk bij de deur.';
      return this.saw.brokenAt === null
        ? 'Links brengen de treden jullie verder omhoog. Die zaag rechts lijkt niet voor niets te draaien.'
        : 'Links gaan jullie verder omhoog. Achter de kapotte zaag klinkt de vloer hol.';
    }
    if (!this.boss.gone)
      return 'Een schot laat hem even wankelen. Dan kan de speler zonder staf vanaf een richel op zijn hoofd springen. Is hij versuft, dan raakt de staf hem.';
    if (this.chest.solved) return 'Achter de sarcofaag is een doorgang vrijgekomen.';
    if (this.gauntletOwner === null)
      return 'De mummie liet een handschoen vallen, voor de speler zonder staf.';
    if (!this.wall.read)
      return 'Een schot van de staf laat een muurplaat oplichten. Voor twee platen hangt een steen: die tilt de straal van de handschoen op terwijl de ander schiet.';
    const gem = this.chest.state === 'open' && this.wall.crossOff();
    return gem
      ? `De ${GEMS[gem].name} is het zeker niet, die streep ik weg. Vergelijk nu de drie platen.`
      : 'Het gaat nog tussen de laatste stenen. Leg elke plaat naast de rij en ga samen bij jullie keuze staan.';
  }
  // The mummy, the gauntlet and the riddle in the hidden chamber. Also outside that chamber as
  // long as the diamond is missing: skipping onwards must never pass it without the reward.
  get inSecretTask() {
    if (this.chest.solved || this.droppedAt !== null) return false;
    if (this.fallen && ['gallery', 'chamber'].includes(this.area)) return true;
    return this.area !== null && this.staff.owner !== null && !this.session.gems.gold;
  }
  // Pause menu: the task up here that skipTask() completes, or null while something plays.
  get currentTask() {
    if (this.passage || this.leaving || this.finale) return null;
    if (this.area === null || (this.area === 'gallery' && this.staff.owner === null))
      return 'de zonnestaf pakken';
    if (this.inSecretTask) return 'de secret task, met diamant';
    if (this.area === 'gallery' || this.area === 'chamber') return 'naar het terras';
    if (this.area === 'summit') return 'de diamanten in het altaar';
    return this.droppedAt === null ? 'naar de top' : 'door de deur naar Level 2';
  }
  skipTask(s) {
    this.pots.open = false;
    this.staff.shots = [];
    if (this.area === null || (this.area === 'gallery' && this.staff.owner === null)) {
      if (this.area === null) this.goTo(s, 'gallery', G.door.x + 45, G.floor);
      this.staff.take(1);
      this.stairsAt = s.time;
    } else if (this.inSecretTask) {
      if (this.area !== 'chamber') {
        Object.assign(this, { fallen: true, fallenAt: s.time, crack: 1 });
        this.goTo(s, 'chamber', 930, C.floor);
        s.checkpoints = C.spawn.map((x) => ({ x, y: C.floor }));
      }
      if (!this.boss.gone) {
        this.boss.lid = 1;
        this.boss.wraps = [];
        this.boss.go('gone');
      }
      this.giveItems();
      this.traps.stop();
      this.chest.go('solved');
      s.collectDiamond(this.chest.gemRect(this.wall.truth));
    } else if (this.area === 'gallery') this.goTo(s, 'terrace', T.doors.left.x + 45, T.floor);
    else if (this.area === 'chamber') this.goTo(s, 'terrace', T.doors.chamber.x + 45, T.floor);
    else if (this.area === 'summit') this.summit.start(s);
    else if (this.droppedAt === null) this.goTo(s, 'summit', U.hatch.x + 45, U.floor);
    else this.leave(s);
  }
  goTo(s, area, center, floor) {
    this.rescue = null;
    this.arrive(s, area, center, floor);
    s.camera.y = CAMERAS[area];
    s.camera.velocityY = 0;
    this.dim = this.brightness;
    s.capturePreviousFrame();
  }
  saveProgress() {
    return {
      area: this.passage?.area ?? this.area,
      staff: this.staff.owner,
      gauntlet: this.gauntletOwner,
      sawBroken: this.saw.brokenAt !== null,
      fallen: this.fallen,
      mummyDown: this.boss.gone || this.boss.state === 'defeat',
      solved: this.chest.solved,
      barBroken: this.bar.brokenAt !== null,
      dropped: this.droppedAt !== null,
    };
  }
  // The mummy and the riddle start again when they were not finished.
  restoreProgress(s, saved) {
    if (!Object.hasOwn(CAMERAS, saved.area ?? '')) return;
    const before = -10;
    if (s.players[saved.staff]) {
      this.staff.take(saved.staff);
      this.stairs = 1;
    }
    if (s.players[saved.gauntlet]) giveItem(this.session, saved.gauntlet, GAUNTLET_ITEM);
    if (saved.sawBroken) this.saw = { hits: SAW_HITS, brokenAt: before, hitAt: before };
    if (saved.barBroken) Object.assign(this.bar, { hits: SAW_BAR.hits, brokenAt: before });
    if (saved.fallen) Object.assign(this, { fallen: true, fallenAt: before, crack: 1 });
    if (saved.mummyDown) {
      this.boss.lid = 1;
      this.boss.go('gone');
      this.boss.x = 1100;
    }
    if (saved.solved) {
      this.chest.go('solved');
      this.chest.t = 2;
    }
    if (saved.dropped) this.droppedAt = before;
    // Whoever was still falling lands in the chamber.
    const area = saved.area === 'gallery' && this.fallen ? 'chamber' : saved.area;
    const [center, floor] = {
      gallery: [G.door.x + 45, G.floor],
      chamber: [930, C.floor],
      terrace: [(saved.solved ? T.doors.chamber.x : T.doors.left.x) + 45, T.floor],
      summit: [U.hatch.x + 45, U.floor],
    }[area];
    this.goTo(s, area, center, floor);
    if (area === 'chamber') s.checkpoints = C.spawn.map((x) => ({ x, y: C.floor }));
  }
  // Development checkpoints only.
  skip(s, point) {
    const give = () => {
      this.staff.take(1);
      this.stairs = 1;
    };
    if (point !== 'staf') give();
    if (point === 'staf') this.arrive(s, 'gallery', G.door.x + 45, G.floor);
    if (point === 'top') {
      s.session.gems.gold = true;
      this.arrive(s, 'summit', U.hatch.x + 45, U.floor);
    }
    if (point === 'terras') this.arrive(s, 'terrace', T.doors.left.x + 45, T.floor);
    if (point === 'mummie' || point === 'kist') {
      this.saw = { hits: SAW_HITS, brokenAt: -10, hitAt: -10 };
      this.fallen = true;
      this.fallenAt = -10;
      this.crack = 1;
      this.arrive(s, 'chamber', 930, C.floor);
      this.dim = 0;
      s.checkpoints = C.spawn.map((x) => ({ x, y: C.floor }));
    }
    if (point === 'kist') {
      this.boss.lid = 1;
      this.boss.go('gone');
      this.boss.x = 1100;
    }
    s.camera.y = CAMERAS[this.area];
    this.dim = this.brightness;
    s.capturePreviousFrame();
  }
}
export const TOMB_POINTS = ['staf', 'mummie', 'kist', 'terras', 'top'];
