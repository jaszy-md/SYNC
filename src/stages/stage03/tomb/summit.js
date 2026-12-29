import { gameplayAudio } from '../../../core/audio.js';
import { gateSounds } from '../../../shared/gate/gateAudio.js';
import { destinationFor } from '../stage03Transitions.js';
import { SUMMIT as U, TERRACE as T } from './tombLayout.js';

export const GEM_ORDER = ['blue', 'green', 'gold'];
// Seconds in the ending. With three gems: the gems fly in, the game window starts to grow, the
// beam breaks out, the window is as large as the page, the whole pyramid comes into view, cracks
// and bursts, and behind it the players go in through a stone mouth and come out in Level 5.
// src/ui/worldGate.js paints everything outside the game window.
export const FINALE = {
  fly: 2.2,
  grow: 2.6,
  beam: 3.8,
  full: 4.6,
  wide: 5.8,
  crack: 7.2,
  burst: 8.4,
  change: 9.6,
  world: 11.2,
  scatter: 11.3,
  end: 13.2,
};
// Without all three: the top cracks and everything drops one floor.
export const PLAIN = { fly: 2.2, crack: 2.8, fall: 4 };
const GRAVITY = 1500;
export const DROP = T.floor - U.floor;

export class Summit {
  finale = null;
  near(p) {
    return p.grounded && Math.abs(p.x + p.w / 2 - U.altar.x - U.altar.w / 2) < 95;
  }
  update(s, inputs) {
    const user = s.players.find((p) => inputs[p.id]?.interact && this.near(p));
    if (!user) return;
    if (!s.players.every((p) => this.near(p))) {
      s.say(user.id, 'Kom erbij, dit doen we samen!');
      return;
    }
    this.start(s);
  }
  start(s) {
    const gems = GEM_ORDER.filter((c) => s.session.gems[c]);
    const all = gems.length === GEM_ORDER.length;
    this.finale = { t: 0, all, gems, placed: 0 };
    if (all) {
      s.destination = destinationFor('alternate', s.session, s.routes);
      s.exitAnimation = { t: 0, duration: FINALE.end };
    }
    s.talk = null;
    s.players.forEach((p, id) => Object.assign(p, { vx: 0, facing: id ? -1 : 1 }));
  }
  // 0..1: how far gem `index` has flown into its socket.
  flight(index) {
    return Math.max(0, Math.min(1, ((this.finale?.t ?? 0) - index * 0.55) / 0.9));
  }
  get shake() {
    const f = this.finale;
    if (f && !f.all) return f.t < PLAIN.crack ? 0 : f.t < PLAIN.fall ? 5 : 2;
    if (!f || f.t < FINALE.fly) return 0;
    if (f.t < FINALE.beam) return ((f.t - FINALE.fly) / (FINALE.beam - FINALE.fly)) * 4;
    return f.t < FINALE.burst ? 9 : 0;
  }
  // How far everything on the top has dropped.
  get fallen() {
    const f = this.finale;
    if (!f || f.all) return 0;
    return Math.min(DROP, (GRAVITY / 2) * Math.max(0, f.t - PLAIN.fall) ** 2);
  }
  advance(dt, s) {
    const f = this.finale,
      before = f.t;
    f.t = before + dt;
    if (f.all) s.exitAnimation.t = f.t;
    const passed = (moment) => before < moment && f.t >= moment;
    while (f.placed < f.gems.length && this.flight(f.placed) === 1) {
      gateSounds.glimmer(f.placed * 3);
      f.placed++;
    }
    if (f.all) {
      if (passed(FINALE.fly)) gateSounds.stone(3);
      if (passed(FINALE.beam)) {
        gateSounds.treasure();
        s.say(1, 'Aaahh, alles schudt!');
      }
      if (passed(FINALE.wide)) gateSounds.stone(2.6);
      if (passed(FINALE.burst)) {
        gameplayAudio.play('pot');
        gateSounds.magic();
        gateSounds.stone(1.6);
      }
      if (passed(FINALE.world)) gateSounds.treasure();
    } else {
      if (passed(PLAIN.fly)) s.say(0, 'Er blijven gaten open...');
      if (passed(PLAIN.crack)) gateSounds.stone(1.8);
      if (passed(PLAIN.fall)) s.say(1, 'Aaahh!');
      if (f.t >= PLAIN.fall) s.tomb.drop(s, this.fallen);
    }
    if (f.all && f.t >= FINALE.end) s.complete = true;
  }
}
