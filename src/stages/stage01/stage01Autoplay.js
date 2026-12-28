import { Autoplay, centerX, feet, standsOn } from '../../core/autoplay.js';

const EXPLORER = 0;
const TECH = 1;
const FLOOR_Y = 600;
// The players meet the guards on the open floor, with room behind them to back away.
const FIGHT_X = 740;
const PATROL = 45;
const RIGHT_EDGE = 1150;
// Distances to a guard: too close, safe again, and close enough to shoot.
const DANGER = 165;
const SAFE = 270;
const FIRING_RANGE = 255;
const EXPLORER_DANGER = 280;
const EXPLORER_SAFE = 350;
const DODGE_TIME = 0.26;

// Plays all of Stage 1: both symbols, the battery, the charge pads, the guards with the
// secret diamond, the key and the portal. On the way it makes a few typical mistakes on
// purpose, so the viewer sees what goes wrong and why the right way works.
export class Stage1Autoplay extends Autoplay {
  *route() {
    yield* this.symbols();
    yield* this.battery();
    yield* this.charge();
    yield* this.guards();
    yield* this.key();
    yield* this.exit();
  }

  *climbAccess() {
    const [access] = this.accessPlatforms();
    yield* this.walk(EXPLORER, access.x - 24);
    yield* this.leap(EXPLORER, access, access.x + 40);
  }

  accessPlatforms() {
    const [, access, maintenance] = this.stage.platforms;
    return [access, maintenance];
  }

  *symbols() {
    const { stage } = this;
    const { clue, code, symbolBlocks } = stage.symbolPuzzle;
    const blockX = (symbol) => centerX(symbolBlocks.find((block) => block.symbol === symbol));
    yield* this.explain('Speler 1 klimt omhoog om de symbolen te lezen');
    yield* this.climbAccess();
    yield* this.walk(EXPLORER, centerX(clue));
    yield* this.press(EXPLORER);
    yield* this.explain(`De code is ${code.join(' en ')}, in die volgorde`);
    // The second symbol first: the block glows red and nothing is entered.
    this.label = `Fout voorbeeld: Speler 2 begint met ${code[1]}`;
    yield* this.walk(TECH, blockX(code[1]));
    yield* this.press(TECH, 0);
    yield* this.explain('Verkeerde volgorde: het blok licht rood op en telt niet');
    this.label = `Nu goed: eerst ${code[0]}, dan ${code[1]}`;
    for (const symbol of code) {
      yield* this.walk(TECH, blockX(symbol));
      yield* this.press(TECH);
    }
  }

  *battery() {
    const { stage } = this;
    const [, maintenance] = this.accessPlatforms();
    yield* this.explain('Speler 2 haalt de batterij');
    yield* this.fetchBattery();
    this.label = 'Fout voorbeeld: alleen naar de poort lopen';
    yield* this.walk(TECH, stage.gateA.x - 34, { jump: false });
    yield* this.explain('De poort blijft dicht zolang niemand op de drukplaat staat');
    this.label = 'Speler 1 gaat op de drukplaat staan';
    yield* this.walk(EXPLORER, centerX(stage.plate));
    yield* this.wait(0.8);
    yield* this.walk(TECH, centerX(stage.socketA));
    yield* this.press(TECH);
    yield* this.explain('De batterij geeft de brug stroom');
    this.label = 'Fout voorbeeld: de batterij te vroeg weghalen';
    yield* this.press(TECH, 0);
    yield* this.explain('Zonder batterij verdwijnt de brug weer');
    this.label = 'Batterij terug, zodat Speler 1 kan oversteken';
    yield* this.press(TECH);
    yield* this.wait(0.5);
    this.label = 'Over de brug naar de lier';
    yield* this.walk(EXPLORER, 396);
    yield* this.leap(EXPLORER, stage.bridge);
    yield* this.walk(EXPLORER, stage.bridge.x + stage.bridge.w - 8);
    yield* this.leap(EXPLORER, maintenance, maintenance.x + 30);
    yield* this.walk(EXPLORER, centerX(stage.winch));
    yield* this.press(EXPLORER);
    yield* this.explain('De lier opent de tweede poort, nu mag de batterij mee');
    yield* this.press(TECH);
    yield* this.walk(TECH, centerX(stage.blaster));
    yield* this.press(TECH);
    yield* this.walk(TECH, centerX(stage.socketB));
    yield* this.press(TECH);
  }

  *fetchBattery() {
    yield* this.walk(TECH, centerX(this.stage.cell));
    yield* this.press(TECH);
  }

  *charge() {
    const { stage } = this;
    const [left, right] = stage.chargePads;
    this.label = 'Samen de batterij opladen';
    yield* this.together(this.walk(EXPLORER, centerX(left)), this.walk(TECH, centerX(right)));
    yield* this.wait(0.5);
    this.label = 'Fout voorbeeld: Speler 2 laat te vroeg los';
    yield* this.holdTogether(() => stage.charge > 1.4);
    const release = this.wait(0.5);
    while (!release.next().done) {
      this.inputs[EXPLORER].interactHeld = true;
      yield;
    }
    yield* this.explain('De lading valt terug naar nul');
    this.label = 'Allebei vasthouden tot de batterij vol is';
    yield* this.holdTogether(() => stage.phase !== 'CHARGE');
  }

  *guards() {
    const { stage } = this;
    const { gem } = stage.blaster;
    this.label = 'Er komt een bewaker aan: samen opletten';
    const careless = { hit: false };
    const defeated = () =>
      stage.miniGuards.length === 2 && stage.guards.every((guard) => guard.state === 'dead');
    while (!defeated()) {
      if (careless.hit) this.fight();
      else this.walkIntoFire(careless);
      this.keepAway();
      if (stage.miniGuards.length) this.label = 'Twee kleine bewakers: zelfde aanpak';
      yield;
    }
    yield;
    if (gem.state !== 'available') return;
    yield* this.explain('De laatste bewaker laat een blauwe diamant vallen');
    yield* this.walk(TECH, centerX(gem));
    yield* this.press(TECH);
    yield* this.until(() => gem.state === 'collected');
  }

  // The closest guard on the floor; guards still up on the platforms cannot be hit.
  nearestGuard(player) {
    const distance = (guard) => Math.abs(centerX(guard) - centerX(player));
    return this.stage.guards
      .filter((guard) => guard.active && feet(guard) >= FLOOR_Y - 2)
      .sort((a, b) => distance(a) - distance(b))[0];
  }

  // Nobody waits motionless for the guards: the players pace around their spot.
  patrol(id, x) {
    const offset = centerX(this.player(id)) - x;
    this.heading ??= [-1, -1];
    if (Math.abs(offset) > PATROL) this.heading[id] = -Math.sign(offset);
    this.inputs[id].move = this.heading[id] * (Math.abs(offset) > PATROL * 2 ? this.pace : 0.35);
  }

  // Jumps over a shot that would reach the player within a moment.
  dodge(id) {
    const player = this.player(id);
    if (!player.grounded) return;
    this.inputs[id].jump = this.stage.guards.some(
      (guard) =>
        (guard.targetPlayerId === null || guard.targetPlayerId === id) &&
        guard.projectiles.some((shot) => {
          const gap = centerX(player) - centerX(shot);
          const closing = (shot.vx - player.vx) * Math.sign(gap);
          const contact = (Math.abs(gap) - player.w / 2) / closing;
          return closing > 0 && contact < DODGE_TIME && shot.y > player.y - 20;
        }),
    );
  }

  // The mistake: the Tech walks straight at the guard, without shooting or dodging.
  walkIntoFire(careless) {
    const tech = this.player(TECH);
    const health = this.stage.health[TECH];
    const guard = this.nearestGuard(tech);
    if (health.value < health.max) {
      careless.hit = true;
      this.retreating = true;
      this.label = 'Geraakt! Afstand houden, springen en dan schieten';
      return;
    }
    if (!guard) {
      this.patrol(TECH, FIGHT_X);
      return;
    }
    this.label = 'Fout voorbeeld: recht op de bewaker aflopen';
    const distance = centerX(guard) - centerX(tech);
    if (Math.abs(distance) > 80) this.inputs[TECH].move = Math.sign(distance) * this.pace;
  }

  // Backs away when a guard comes close, jumps over its shots and fires from a safe distance.
  fight() {
    const tech = this.player(TECH);
    const input = this.inputs[TECH];
    const guard = this.nearestGuard(tech);
    this.dodge(TECH);
    if (!guard) {
      this.retreating = false;
      this.patrol(TECH, FIGHT_X);
      return;
    }
    const distance = centerX(guard) - centerX(tech);
    const toGuard = Math.sign(distance) || -1;
    const cornered = toGuard < 0 && centerX(tech) > RIGHT_EDGE;
    if (Math.abs(distance) > SAFE || cornered) this.retreating = false;
    else if (Math.abs(distance) < DANGER) this.retreating = true;
    if (this.retreating) input.move = -toGuard;
    else if (Math.abs(distance) > FIRING_RANGE || tech.facing !== toGuard)
      input.move = toGuard * this.pace;
    else {
      input.move = cornered ? 0 : toGuard * 0.2;
      input.shoot = true;
    }
  }

  // The Explorer has no weapon: stays behind the Tech, runs from guards and jumps over shots.
  keepAway() {
    const explorer = this.player(EXPLORER);
    const guard = this.nearestGuard(explorer);
    const distance = guard ? Math.abs(centerX(guard) - centerX(explorer)) : Infinity;
    if (distance < EXPLORER_DANGER) this.fleeing = true;
    else if (distance > EXPLORER_SAFE) this.fleeing = false;
    this.dodge(EXPLORER);
    const cover = RIGHT_EDGE - PATROL;
    if (!this.fleeing) this.patrol(EXPLORER, Math.min(cover, centerX(this.player(TECH)) + 130));
    else if (centerX(explorer) < cover - PATROL) this.inputs[EXPLORER].move = 1;
    else this.patrol(EXPLORER, cover);
  }

  *key() {
    const { stage } = this;
    const [access] = this.accessPlatforms();
    this.label = 'Speler 1 haalt de sleutel';
    yield* this.climbAccess();
    yield* this.walk(EXPLORER, access.x + 16);
    yield* this.leap(EXPLORER, stage.keyPlatform, centerX(stage.key));
    yield* this.walk(EXPLORER, centerX(stage.key));
    yield* this.press(EXPLORER);
  }

  *exit() {
    const { stage } = this;
    const { door, portalPlatform, exitSteps } = stage;
    this.label = 'Met de sleutel naar het portaal';
    yield* this.together(this.openDoor(), this.walk(TECH, exitSteps[0].x - 40));
    this.label = 'Fout voorbeeld: Speler 1 wil alleen vertrekken';
    yield* this.walk(EXPLORER, centerX(door) - 14);
    const alone = this.wait(1.6);
    yield* this.hold(EXPLORER, { interactHeld: true }, () => alone.next().done);
    yield* this.explain('Het portaal opent pas als jullie er allebei staan');
    this.label = 'Speler 2 komt er ook bij';
    for (const step of [...exitSteps, portalPlatform])
      if (!standsOn(this.player(TECH), step)) yield* this.leap(TECH, step);
    yield* this.together(
      this.walk(EXPLORER, centerX(door) - 14),
      this.walk(TECH, centerX(door) + 14),
    );
    this.label = 'Samen vasthouden';
    yield* this.wait(0.4);
    yield* this.holdTogether(() => stage.exitAnimation);
  }

  *openDoor() {
    const { portalPlatform } = this.stage;
    yield* this.walk(EXPLORER, portalPlatform.x - 24);
    yield* this.leap(EXPLORER, portalPlatform, portalPlatform.x + 30);
    yield* this.press(EXPLORER);
  }
}
