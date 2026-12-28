import { ANUBIS } from '../anubisConfig.js';
import { CHAMBER as C, GALLERY as G, SUMMIT as U, TERRACE as T } from './tombLayout.js';

const FLOOR = 2600;
const center = (p) => p.x + p.w / 2;
const feet = (p) => p.y + p.h;
const middle = (r) => r.x + r.w / 2;
const walk = (p, x, margin = 5) =>
  Math.abs(center(p) - x) > margin ? { move: Math.sign(x - center(p)) } : {};
const at = (p, x, margin = 8) => p.grounded && Math.abs(center(p) - x) < margin;

// Plays everything after the scales with ordinary inputs. Every choice follows from the
// state of the room, so it can also take over halfway.
export class TombAutoplay {
  label = 'De treden naar de bovenste deur';
  done = false;
  ticks = 0;
  sample(s) {
    this.ticks++;
    const { tomb } = s;
    if (tomb.passage || s.doorTransition) return [{}, {}];
    if (tomb.pots.open) return [{ interact: this.press }, {}];
    if (tomb.leaving || (tomb.finale && !tomb.finale.all)) {
      this.done = !!tomb.leaving;
      return [{}, {}];
    }
    if (tomb.area === null) return this.climb(s);
    if (tomb.area === 'gallery') return this.gallery(s);
    if (tomb.area === 'chamber') return this.chamber(s);
    if (tomb.area === 'terrace') return this.terrace(s);
    this.label = 'De diamanten in het altaar leggen';
    this.done = !!tomb.finale;
    return this.done ? [{}, {}] : this.together(s, middle(U.altar), { interact: true });
  }
  // A short press now and then, as a player would do.
  get press() {
    return this.ticks % 30 === 0;
  }
  together(s, x, action) {
    const spots = s.players.map((_, id) => x + (id ? 14 : -14));
    const ready = s.players.every((p, id) => at(p, spots[id]));
    return s.players.map((p, id) => ({
      ...walk(p, spots[id]),
      ...(ready && id === 0 && this.press ? action : {}),
    }));
  }
  climb(s) {
    this.label = 'De treden naar de bovenste deur';
    const route = [...ANUBIS.steps, ANUBIS.landing];
    const landed = s.players.map((p) => p.grounded && Math.abs(feet(p) - ANUBIS.landing.y) < 2);
    if (landed.every(Boolean))
      return this.together(s, middle(ANUBIS.upperDoor), { interact: true });
    if (s.scales.gateProgress < 1) return [{}, {}];
    return s.players.map((p, id) => {
      if (landed[id]) return walk(p, middle(ANUBIS.upperDoor) + (id ? 14 : -14));
      // In the air: keep steering to the step above the last one.
      if (!p.grounded) return { move: this.heading?.[id] ?? 0 };
      const support = route.findIndex((r) => Math.abs(feet(p) - r.y) < 2);
      const next = route[support + 1];
      const launch = next.x - p.w / 2 - 6;
      this.heading ??= [0, 0];
      // Behind the steps there is only the way back over the lowest one.
      if (Math.abs(feet(p) - FLOOR) < 2 && center(p) > launch + 12) {
        this.heading[id] = -1;
        return { move: -1, jump: this.press };
      }
      if (!at(p, launch)) return walk(p, launch);
      this.heading[id] = 1;
      return { move: 1, jump: true };
    });
  }
  gallery(s) {
    const { tomb } = s,
      { staff } = tomb;
    const actions = [{}, {}];
    if (staff.owner === null) {
      this.label = 'De zonnestaf pakken';
      const x = middle(G.staff);
      actions[1] = at(s.players[1], x, 20) ? { interact: this.press } : walk(s.players[1], x);
      return actions;
    }
    if (tomb.stairs < 1) return actions;
    const carrier = s.players[staff.owner];
    if (tomb.saw.brokenAt === null) {
      this.label = 'De zaag kapot schieten';
      // Coming from the saw, walk back far enough to turn around towards it.
      const x = center(carrier),
        back = carrier.facing !== 1 && x > 1400;
      if (back || x > 1440) actions[carrier.id] = { move: -1 };
      else if (carrier.facing !== 1 || x < 1365) actions[carrier.id] = { move: 1 };
      else actions[carrier.id] = { shoot: this.press };
      return actions;
    }
    // One player tests the cracked floor; the stage itself sends the other one after them.
    this.label = 'Over de krakende vloer';
    const first = s.players[1 - staff.owner];
    if (!tomb.fallen) actions[first.id] = walk(first, middle(G.weakFloor));
    else if (!tomb.rescue)
      for (const p of s.players)
        if (feet(p) <= G.floor + 2) actions[p.id] = walk(p, middle(G.weakFloor));
    return actions;
  }
  chamber(s) {
    const { boss, chest } = s.tomb;
    if (!boss.gone) {
      this.label = 'Samen de mummie verslaan';
      return boss.fighting ? this.fight(s) : [{}, {}];
    }
    if (chest.solved) {
      this.label = 'Terug naar de piramide';
      return this.together(s, middle(C.exit), { interact: true });
    }
    const { wall, gauntlet, gauntletOwner, staff } = s.tomb,
      partner = s.players[1 - staff.owner];
    if (gauntletOwner === null) {
      this.label = 'De handschoen oppakken';
      const actions = [{}, {}];
      if (!gauntlet) return actions;
      const x = middle(gauntlet);
      // Standing on a ledge above it: step off first.
      if (feet(partner) < C.floor - 3) actions[partner.id] = { move: partner.facing };
      else actions[partner.id] = at(partner, x, 20) ? { interact: this.press } : walk(partner, x);
      return actions;
    }
    if (chest.state !== 'open' || chest.spread < 1) return [{}, {}];
    if (!wall.read) {
      this.label = 'Samen de muren lezen';
      return this.readWall(s, partner);
    }
    this.label = 'De ware steen kiezen';
    return this.together(s, C.gems[wall.truth], { interact: true });
  }
  // The partner holds the stone up while the carrier lights the plate behind it.
  readWall(s, partner) {
    const { wall, staff } = s.tomb,
      carrier = s.players[staff.owner],
      index = wall.lit.indexOf(false),
      x = middle(C.plates[index]);
    const actions = [{}, {}];
    if (C.plates[index].stone)
      actions[partner.id] = { ...walk(partner, x), gauntletHeld: wall.near(partner) === index };
    const gap = x - center(carrier),
      side = Math.sign(gap) || 1;
    // Too close to turn towards it: first take a few steps away.
    if (Math.abs(gap) < 30) this.stepBack ??= -side;
    else if (Math.abs(gap) > 70) this.stepBack = null;
    if (this.stepBack) actions[carrier.id] = { move: this.stepBack };
    else if (Math.abs(gap) > 260) actions[carrier.id] = { move: side };
    else if (carrier.facing !== side) actions[carrier.id] = { move: side };
    else if (wall.lift[index] > 0.85) actions[carrier.id] = { shoot: this.press };
    return actions;
  }
  terrace(s) {
    if (s.tomb.droppedAt !== null) {
      this.label = 'Door de deur naar Level 2';
      return this.together(s, middle(T.doors.level2), { interact: true });
    }
    const { bar, staff } = s.tomb,
      carrier = s.players[staff.owner];
    if (bar.brokenAt !== null) {
      this.label = 'Naar de top van de piramide';
      return this.together(s, middle(T.doors.top), { interact: true });
    }
    this.label = 'De zaagrol stuk schieten';
    // Both wait beside the groove, on the side where they already stand.
    this.back ??= [false, false];
    const actions = s.players.map((p, id) => {
      const x = center(p),
        left = x < (T.groove.from + T.groove.to) / 2;
      // Step well back, so there is room to turn around towards it.
      if (left ? x > 1618 : x < 1792) this.back[id] = true;
      else if (left ? x < 1585 : x > 1825) this.back[id] = false;
      return this.back[id] ? { move: left ? -1 : 1 } : {};
    });
    const side = Math.sign(bar.x - center(carrier)) || 1,
      far = Math.abs(bar.x - center(carrier)) > 550;
    if (actions[carrier.id].move) return actions;
    actions[carrier.id] = far || carrier.facing !== side ? { move: side } : { shoot: this.press };
    return actions;
  }
  fight(s) {
    const { boss, staff } = s.tomb,
      carrier = s.players[staff.owner],
      partner = s.players[1 - staff.owner];
    const actions = [{}, {}];
    const open = boss.state === 'open',
      ready = this.jumpIn(s, partner, actions);
    const gap = boss.x - center(carrier),
      side = Math.sign(gap) || 1;
    if (!open && Math.abs(gap) < 200) {
      // Keep away; in a corner, hop over him by way of the ledges.
      const cornered = side > 0 ? carrier.x < 800 : carrier.x + carrier.w > 1840;
      actions[carrier.id] = { move: cornered ? 0 : -side, jump: cornered && this.press };
      if (cornered && carrier.facing === side) actions[carrier.id].shoot = this.press;
      else if (cornered) actions[carrier.id].move = side;
    } else if (carrier.facing !== side) actions[carrier.id] = { move: side };
    // Stagger him only when the partner stands ready to jump.
    else if (open || ready) actions[carrier.id] = { shoot: this.press };
    return actions;
  }
  // The partner waits on a high ledge and lands on his head when he comes close.
  jumpIn(s, p, actions) {
    const { boss } = s.tomb,
      closed = ['walk', 'windUp'].includes(boss.state),
      left = boss.x < C.coffin.x,
      [outer, high] = left ? [C.ledges[0], C.ledges[1]] : [C.ledges[5], C.ledges[4]],
      spot = middle(high) + (left ? 35 : -35),
      y = feet(p),
      gap = Math.abs(boss.x - center(p));
    const go = (action) => {
      actions[p.id] = action;
    };
    if (!p.grounded) {
      if (this.diving && closed) go(walk(p, boss.x, 4));
      else go(walk(p, this.aim ?? spot, 4));
      return false;
    }
    this.diving = false;
    if (Math.abs(y - high.y) < 2 && Math.abs(center(p) - middle(high)) < 80) {
      if (closed && gap < 150 && gap > 20) {
        this.diving = true;
        go({ ...walk(p, boss.x, 4), jump: true });
      } else go(walk(p, spot));
      return closed && gap < 330;
    }
    this.aim = middle(high);
    if (Math.abs(y - outer.y) < 2) {
      const edge = Math.abs(center(p) - middle(high)) < 135;
      go({ ...walk(p, middle(high)), jump: edge });
    } else if (y < C.floor - 3) go(walk(p, middle(high)));
    else {
      // From the floor onto the low ledge beside it, from the open side.
      const start = left ? outer.x + outer.w + 32 : outer.x - 32;
      this.aim = middle(outer);
      if (at(p, start, 14)) go({ ...walk(p, middle(outer)), jump: true });
      else go(walk(p, start));
    }
    return false;
  }
}
