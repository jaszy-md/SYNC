import { gallerySaw } from './pyramidTraps.js';
import { COUNTERWEIGHT as C, SECRET as G, ENTRANCE as E } from './stage03Layout.js';
import { CHAMBER } from './diamondChamber.js';

const idle = () => ({ move: 0, jump: false, crouch: false, interact: false, interactHeld: false });
const controls = (holds = []) =>
  [0, 1].map((id) => ({ ...idle(), interactHeld: holds.includes(id) }));
const at = (p, x) => p.grounded && Math.abs(p.x - x) <= 2;
function steer(stage, targets, holds = []) {
  const inputs = controls(holds);
  targets.forEach((x, id) => {
    if (x !== null && Math.abs(stage.players[id].x - x) > 1)
      inputs[id].move = Math.sign(x - stage.players[id].x);
  });
  return inputs;
}
const walk = (label, targets, holds = []) => ({
  label,
  until: (s) => targets.every((x, id) => x === null || at(s.players[id], x)),
  input: (s) => steer(s, targets, holds),
});
const wait = (label, until, holds = []) => ({ label, until, input: () => controls(holds) });
const interact = (label, id, until, holds = []) => ({
  label,
  until,
  input: () => {
    const a = controls(holds);
    a[id].interact = true;
    return a;
  },
});
function jump(label, x, feet, holds = [], id = 0) {
  let started = false;
  return {
    label,
    until: (s) =>
      started && at(s.players[id], x) && Math.abs(s.players[id].y + s.players[id].h - feet) < 1,
    input: (s) => {
      const targets = [null, null];
      targets[id] = x;
      const a = steer(s, targets, holds);
      a[id].jump = !started;
      started = true;
      return a;
    },
  };
}
const exit = (label, room, targets, holds = []) => ({
  label,
  until: (s) => s.room === room,
  input: (s) => steer(s, targets, holds),
});

// A demonstration driver: emits the same two input objects as keyboards/gamepads.
// It never marks tasks complete, teleports players, grants gems or bypasses hazards.
export class Stage3Autoplay {
  active = true;
  index = 0;
  constructor() {
    this.steps = [
      walk('Naar de kettingpoort', [400, 400]),
      jump('Eerste buitentrede', 450, 520, [1]),
      jump('Tweede buitentrede', 550, 460, [1]),
      jump('Naar de veiligheidsgrendels', 650, 400, [1]),
      jump('Ankerwachter naar de entree', 450, 520, [], 1),
      jump('Ankerwachter naar de tweede trede', 550, 460, [], 1),
      jump('Ankerwachter bovenlangs', 650, 400, [], 1),
      walk('Ankerwachter naar het kettingwiel', [null, E.winch.x]),
      interact('Eerste borgpen vrijmaken', 0, (s) => s.entrance.released >= 1, [1]),
      walk('Naar de tweede borgpen', [765, null], [1]),
      interact('Tweede borgpen vrijmaken', 0, (s) => s.entrance.released >= 2, [1]),
      wait('De kettingpoort optillen', (s) => s.entranceOpen, [1]),
      exit('Piramide betreden', 'counterweight', [1090, 1110]),
      walk('De grote lift voorbereiden', [390, C.winch.x]),
      jump('Op de lift', 450, 565),
      wait('Ankerwachter tilt de lift', (s) => s.counterweight.liftY <= 350, [1]),
      walk('Naar de bovenbediening', [C.latch.x, null], [1]),
      interact('Bediening overnemen', 0, (s) => s.counterweight.remote),
      wait('Lift laten zakken', (s) => s.counterweight.liftY >= 565),
      walk('Ankerwachter naar de lift', [null, 390]),
      jump('Ankerwachter stapt op', 450, 565, [], 1),
      wait('Partner omhooghalen', (s) => s.counterweight.done, [0]),
      exit('Samen naar de zonnegalerij', 'solar', [1090, 1110]),
      walk('De zonnestaf vinden', [120, 170]),
      interact('Staff oppakken', 0, (s) => s.staff.owner === 0),
      jump('Eerste galerijtrede', 218, 520),
      jump('Tweede galerijtrede', 308, 460),
      jump('Naar de eerste spiegel', 420, 400),
      jump('Ankerwachter klimt', 218, 520, [], 1),
      jump('Ankerwachter klimt verder', 308, 460, [], 1),
      jump('Eerste spiegel verankeren', 420, 400, [], 1),
      interact('Spiegel op het oog richten', 1, (s) => s.solar.orientation === 2, [1]),
      jump('Naar het eerste kristal', 550, 340, [1]),
      {
        label: 'Eerste energiesluis openen',
        until: (s) => s.solar.matched >= 1,
        input: () => {
          const a = controls([1]);
          a[0].shoot = true;
          return a;
        },
      },
      jump('Volgende verdieping', 690, 280),
      jump('Ankerwachter naar de brug', 550, 340, [], 1),
      jump('Tweede spiegel bereiken', 690, 280, [], 1),
      interact('Spiegel naar de zon', 1, (s) => s.solar.orientation === 0, [1]),
      jump('Naar het tweede kristal', 810, 220, [1]),
      {
        label: 'Tweede energiesluis openen',
        until: (s) => s.solar.matched >= 2,
        input: () => {
          const a = controls([1]);
          a[0].shoot = true;
          return a;
        },
      },
      jump('Naar de bovenste galerij', 970, 160),
      jump('Ankerwachter hogerop', 810, 220, [], 1),
      jump('Derde spiegel bereiken', 970, 160, [], 1),
      interact('Spiegel naar het water', 1, (s) => s.solar.orientation === 1, [1]),
      walk('Het laatste kristal richten', [990, null], [1]),
      {
        label: 'Derde energiesluis openen',
        until: (s) => s.solar.done,
        input: () => {
          const a = controls([1]);
          a[0].shoot = true;
          return a;
        },
      },
      walk('Het verborgen reliëf ontdekken', [990, G.crack.x]),
      wait('De verborgen sterrenkaart lezen', (s) => s.secret.reveal >= 0.95, [1]),
      {
        label: 'Geheime doorgang openen',
        until: (s) => s.room === 'secret',
        input: () => {
          const a = controls([1]);
          a[0].shoot = true;
          return a;
        },
      },
      walk('Het grafmechanisme voorbereiden', [420, G.wheel.x]),
      jump('Het graf beklimmen', 470, 520, [1]),
      jump('Hoger in het graf', 560, 460, [1]),
      jump('Het observatorium bereiken', 650, 400, [1]),
      walk('Het eerste sterrenoog richten', [700, null], [1]),
      interact('De waterlens plaatsen', 1, (s) => s.secret.orientation === 1, [1]),
      {
        label: 'Eerste sterrenoog opladen',
        until: (s) => s.secret.matched >= 1 || s.secret.done,
        input: () => {
          const a = controls([1]);
          a[0].shoot = true;
          return a;
        },
      },
      interact('De ooglens plaatsen', 1, (s) => s.secret.orientation === 2, [1]),
      {
        label: 'Tweede sterrenoog opladen',
        until: (s) => s.secret.matched >= 2 || s.secret.done,
        input: () => {
          const a = controls([1]);
          a[0].shoot = true;
          return a;
        },
      },
      walk('De verborgen diamant bereiken', [G.gem.x, null], [1]),
      wait('De derde ster verzamelen', (s) => s.secret.done, [0, 1]),
      wait('Diamant veilig bewaren', (s) => s.session.gems.gold && !s.gemFlight, [1]),
      walk('Lichtdrager keert terug', [65, null], [1]),
      exit('Samen het graf verlaten', 'solar', [40, 65], [0, 1]),
      exit('Naar de kroonkamer', 'chamber', [1090, 1110]),
      {
        label: 'De drie sterren activeren',
        until: (s) =>
          !this.allGems(s) ||
          (s.chamber.unlockedAt !== null && s.time - s.chamber.unlockedAt >= 1.5),
        input: (s) =>
          steer(
            s,
            CHAMBER.contacts.map((c) => c.x),
            [0, 1],
          ),
      },
      {
        label: 'Samen het portaal gebruiken',
        until: (s) => !!s.exitAnimation,
        input: (s) => {
          const portal = CHAMBER[this.allGems(s) ? 'alternate' : 'regular'];
          return steer(s, [portal.x, portal.x + 25], [0, 1]);
        },
      },
    ];
  }
  allGems(stage) {
    return ['blue', 'green', 'gold'].every((c) => stage.session.gems[c]);
  }
  get label() {
    return this.steps[this.index]?.label ?? 'Portaal geactiveerd';
  }
  sample(stage) {
    while (this.index < this.steps.length && this.steps[this.index].until(stage)) this.index++;
    const actions = this.steps[this.index]?.input(stage) ?? controls();
    const p = stage.players[0];
    if (
      stage.room === 'counterweight' &&
      !stage.counterweight.remote &&
      actions[0].move > 0 &&
      p.x >= 668 &&
      p.x <= 674 &&
      ![stage.time, stage.time + 0.5].every((t) => {
        const saw = gallerySaw(t);
        return saw.y + saw.r < 290;
      })
    )
      actions[0].move = 0;
    return actions;
  }
}
