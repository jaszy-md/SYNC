import { ENTRANCE as E, COUNTERWEIGHT as C, SOLAR as S, SECRET as G } from './stage03Layout.js';
import { CHAMBER } from './diamondChamber.js';
import { PyramidNavigator } from './pyramidNavigator.js';
const blank = () => ({ move: 0, jump: false, interact: false, interactHeld: false, shoot: false });
export class Stage3Autoplay {
  active = true;
  label = 'Onderdelen verzamelen';
  phase = 0;
  nav = new PyramidNavigator();
  sample(s) {
    const a = [blank(), blank()];
    const move = (id, x, y) => this.nav.move(s, id, x, y, a);
    const flat = (id, x) => {
      a[id].move = Math.abs(s.players[id].x - x) > 2 ? Math.sign(x - s.players[id].x) : 0;
      return a[id].move === 0;
    };
    const shoot = (target) => {
      const p = s.players[0],
        dir = target.x >= p.x ? 1 : -1;
      if (p.facing !== dir) a[0].move = dir;
      else a[0].shoot = true;
    };
    if (s.panel?.visible) {
      this.label = 'Samen het Egyptische mechanisme herstellen';
      const q = s.panel,
        p = q.parts.find((p) => !p.placed);
      if (!p) return a;
      if (q.readerIndex !== p.kind) a[0].move = q.lastReaderMove ? 0 : 1;
      else a[0].interact = true;
      const c = { x: 0, y: 0, primary: false, cancel: false };
      const target = q.held === null ? p : q.slots.find((t) => t.kind === p.kind),
        dx = target.x - q.cursor.x,
        dy = target.y - q.cursor.y;
      c.x = Math.abs(dx) > 2 ? Math.sign(dx) : 0;
      c.y = Math.abs(dy) > 2 ? Math.sign(dy) : 0;
      if (q.held !== null && p.angle !== target.angle) c.cancel = true;
      if (
        Math.hypot(dx, dy) < 5 &&
        (q.held === null || p.angle === target.angle) &&
        q.readerIndex === p.kind
      )
        c.primary = true;
      a[1].crafting = c;
      return a;
    }
    if (!s.entrance.done) {
      if (!s.entrance.knowledge && flat(0, E.clue.x)) a[0].interact = true;
      if (!s.entrance.delivered.every(Boolean)) {
        const i = s.entrance.carrier ?? s.entrance.delivered.findIndex((x) => !x),
          t = s.entrance.carrier !== null ? E.bench : E.parts[i];
        if (flat(1, t.x)) a[1].interact = true;
      } else if (!s.entrance.repaired) {
        if (flat(1, E.bench.x)) a[1].interact = true;
      } else {
        if (flat(0, E.bench.x)) a[0].interactHeld = true;
        if (flat(1, E.winch.x)) a[1].interactHeld = true;
      }
      return a;
    }
    if (!s.counterweight.done) {
      this.label = 'De fysieke stijgschacht';
      if (this.phase === 0) {
        const x = move(0, 390, 2480),
          y = move(1, C.winch.x, 2480);
        if (x && y) this.phase++;
      } else if (this.phase === 1) {
        if (move(0, 450, C.lift.y)) this.phase++;
      } else if (this.phase === 2) {
        a[1].interactHeld = true;
        if (s.counterweight.liftY <= C.ledge.y) this.phase++;
      } else if (this.phase === 3) {
        a[1].interactHeld = true;
        if (move(0, C.latch.x, C.ledge.y)) a[0].interact = true;
        if (s.counterweight.remote) this.phase++;
      } else if (this.phase === 4) {
        if (s.counterweight.liftY >= C.lift.y) this.phase++;
      } else if (this.phase === 5) {
        if (move(1, 450, C.lift.y)) this.phase++;
      } else a[0].interactHeld = true;
      return a;
    }
    if (!s.solar.done) {
      this.label = 'De vloek van de farao';
      if (s.staff.owner === null) {
        move(1, 435, 1500);
        if (move(0, S.staff.x, 1680)) a[0].interact = true;
        return a;
      }
      if (!s.solar.relics[0]) {
        if (move(1, 435, 1500)) a[1].interact = true;
        move(0, 430, 1680);
        if ((s.solar.wardUntil ?? 0) - s.time < 4) shoot({ x: 505 });
        return a;
      }
      if (s.solar.heavy < 1) {
        if (move(1, 650, 1440)) a[1].interactHeld = true;
        move(0, 480, 1500);
        return a;
      }
      if (!s.solar.relics[1]) {
        if (move(1, 690, 1440)) a[1].interact = true;
        move(0, 690, 1440);
        return a;
      }
      if (!s.solar.bridgeOpen) {
        a[1].interactHeld = true;
        if (move(0, 690, 1440) && s.floors.saws[0].y < 1255) shoot(s.floors.saws[0]);
        if (s.floors.saws[0].frozenUntil > s.time + 2 && move(1, S.bridgeSwitch.x, 1320))
          a[1].interactHeld = true;
        return a;
      }
      if (!s.solar.relics[2]) {
        if (move(1, 980, 1320)) a[1].interact = true;
        move(0, S.clue.x, 1320);
        return a;
      }
      if (!s.solar.knowledge) {
        if (move(0, S.clue.x, 1320)) a[0].interact = true;
        move(1, S.bridgeSwitch.x, 1320);
        a[1].interactHeld = true;
        return a;
      }
      if (!s.solar.panel?.solved && (this.returnPrep ?? 0) < 2) {
        move(1, S.bridgeSwitch.x, 1320);
        a[1].interactHeld = true;
        if ((this.returnPrep ?? 0) === 0) {
          if (move(0, 690, 1440) && s.floors.saws[0].y < 1255) shoot(s.floors.saws[0]);
          if (s.floors.saws[0].frozenUntil - s.time > 6.5) this.returnPrep = 1;
        } else {
          if (move(0, 430, 1680)) shoot({ x: 505 });
          if ((s.solar.wardUntil ?? 0) - s.time > 7) this.returnPrep = 2;
        }
        return a;
      }
      const ready = move(0, 635, 1680);
      a[1].interactHeld = true;
      if (move(1, S.altar.x, 1680)) {
        a[1].interactHeld = true;
        if (!s.solar.panel?.solved) a[1].interact = true;
      }
      if (ready && s.solar.panel?.solved) shoot({ x: 670 });
      return a;
    }
    if (!s.secret.done) {
      this.label = 'De verborgen tombe';
      if (!s.secret.discovered) {
        const r = move(0, 170, 1680),
          q = move(1, 245, 1680);
        if (q) a[1].interactHeld = true;
        if (r && s.secret.reveal > 0.95) shoot({ x: 200 });
        return a;
      }
      if (!this.tombLanded) {
        if (s.players.every((p) => p.grounded && p.y > 1800)) this.tombLanded = true;
        else return a;
      }
      if (!s.secret.energized) {
        const ready = s.floors.saws[1].frozenUntil > s.time + 1 && move(1, G.wheel.x, 2000);
        if (ready) a[1].interactHeld = true;
        if (s.floors.saws[1].frozenUntil - s.time < 2) {
          if (s.players[0].y > 1980) {
            if (s.floors.saws[1].x < 230) shoot(s.floors.saws[1]);
          } else shoot(s.floors.saws[1]);
        } else if (s.secret.bridge) {
          if (!this.tombApproach) {
            if (move(0, 300, 2120)) this.tombApproach = true;
          } else if (move(0, 530, 1940)) shoot({ x: 568 });
        }
        return a;
      }
      if (move(1, G.wheel.x, 2000)) a[1].interactHeld = true;
      if (s.floors.saws[1].frozenUntil - s.time < 2) shoot(s.floors.saws[1]);
      else if (move(0, G.gem.x, 1940)) a[0].interactHeld = true;
      return a;
    }
    if (s.secret.discovered && s.secret.liftY > 1480) {
      this.label = 'Samen terug met de oude lift';
      const r = move(0, 450, s.secret.liftY),
        q = move(1, 485, s.secret.liftY);
      if (r && q) {
        a[0].interactHeld = true;
        a[1].interactHeld = true;
      }
      return a;
    }
    this.label = 'De top bereiken';
    if (!this.crownPassReady) {
      const r = move(0, 650, 1440),
        q = move(1, 690, 1440);
      a[1].interactHeld = true;
      if (r && q && s.floors.saws[0].y < 1255) shoot(s.floors.saws[0]);
      if (s.floors.saws[0].frozenUntil - s.time > 6) this.crownPassReady = true;
      return a;
    }
    a[1].interactHeld = true;

    if (
      s.staff.owner !== null &&
      s.players[0].y > 1300 &&
      s.players[0].x < 800 &&
      s.floors.saws[0].y < 1255
    )
      shoot(s.floors.saws[0]);
    const all = ['blue', 'green', 'gold'].every((c) => s.session.gems[c]);
    if (all && s.chamber.unlockedAt === null) {
      const r = move(0, s.chamber.panel?.solved ? 540 : CHAMBER.clue.x, 760);
      if (move(1, CHAMBER.mechanism.x, 760)) {
        a[1].interactHeld = true;
        if (!s.chamber.panel?.solved) a[1].interact = true;
      }
      if (r) {
        if (!s.chamber.knowledge) a[0].interact = true;
        else if (s.chamber.panel?.solved) shoot({ x: 600 });
      }
      return a;
    }
    const portal = CHAMBER[all ? 'alternate' : 'regular'];
    move(0, portal.x, 760);
    move(1, portal.x + 25, 760);
    return a;
  }
}
