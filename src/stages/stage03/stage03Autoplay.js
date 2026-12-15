import { COUNTERWEIGHT as C, SOLAR as S, SECRET as G } from './stage03Layout.js';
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
      walk('Samen naar de ingang', [912, 1027]),
      wait('Piramide openen', (s) => s.entranceOpen, [0, 1]),
      exit('Piramide betreden', 'counterweight', [1090, 1110]),
      walk('Lift voorbereiden', [390, C.winch.x]),
      jump('Op de lift springen', 450, 565),
      wait('Strength draait het tegenwicht', (s) => s.counterweight.liftY <= 350, [1]),
      walk('Naar het blauwe oog', [572, null], [1]),
      interact('Agility verkleint', 0, (s) => s.players[0].sizeScale === 0.4, [1]),
      walk('Door de smalle doorgang', [C.latch.x, null], [1]),
      wait('Samen de grendel openen', (s) => s.counterweight.done, [0, 1]),
      walk('Het verborgen reliëf onderzoeken', [G.seal.x, G.crack.x]),
      exit('Geheime kamer ontdekken', 'secret', [G.seal.x, G.crack.x], [0, 1]),
      walk('Het grafmechanisme voorbereiden', [G.rune.x, G.wheel.x]),
      interact('Onder de boog passen', 0, (s) => s.players[0].sizeScale === 0.4, [1]),
      walk('Naar de derde diamant', [G.gem.x, null], [1]),
      wait('De diamant verzamelen', (s) => s.secret.done, [0, 1]),
      wait('Diamant naar de HUD', (s) => s.session.gems.gold && !s.gemFlight, [1]),
      walk('Agility veilig terug', [65, null], [1]),
      exit('Samen het graf verlaten', 'counterweight', [40, 65], [0, 1]),
      exit('Naar de zonnegalerij', 'solar', [1090, 1110]),
      walk('Zonneschuif voorbereiden', [170, S.shutter.x]),
      interact('Strength opent de zonneschuif', 1, (s) => s.solar.shutterOpen),
      jump('Eerste klimtrede', 218, 520),
      jump('Tweede klimtrede', 308, 460),
      jump('Naar de lichtlezer', 420, 400),
      walk('Strength naar de klimroute', [null, 170], [0]),
      jump('Strength klimt mee', 218, 520, [0], 1),
      jump('Strength naar de tweede trede', 308, 460, [0], 1),
      jump('Strength naar de galerij', 420, 400, [0], 1),
      ...S.code.flatMap((symbol, index) => [
        walk(
          'Strength volgt de lichtcode',
          [null, S.dials.find((d) => d.symbol === symbol).x],
          [0],
        ),
        interact('Hiëroglief bevestigen', 1, (s) => s.solar.matched > index, [0]),
      ]),
      exit('Naar de diamantkamer', 'chamber', [1090, 1110]),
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
    // Stop before the crusher during its warning/drop; the light reader keeps
    // holding the beam while Strength waits and crosses in the next safe window.
    const p = stage.players[1],
      cycle = stage.time % 4.8;
    if (
      stage.room === 'solar' &&
      !stage.solar.done &&
      actions[1].move > 0 &&
      p.x >= 476 &&
      p.x <= 480 &&
      cycle >= 2.8 &&
      cycle < 4.65
    )
      actions[1].move = 0;
    return actions;
  }
}
