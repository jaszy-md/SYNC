import { Autoplay, centerX, feet, standsOn } from '../../core/autoplay.js';

const EXPLORER = 0;
const TECH = 1;
const FLOOR_Y = 600;
// Waiting spots on the open floor right of gate 2, out of the guards' shooting range.
const FIRING_X = 960;
const COVER_X = 1010;

// Plays all of Stage 1: both symbols, the battery, the charge pads, the guards with the
// secret diamond, the key and the portal.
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
    this.label = 'Symbolen lezen en doorgeven';
    yield* this.climbAccess();
    yield* this.walk(EXPLORER, centerX(clue));
    yield* this.press(EXPLORER);
    for (const symbol of code) {
      yield* this.walk(TECH, centerX(symbolBlocks.find((block) => block.symbol === symbol)));
      yield* this.wait(0.3);
      yield* this.press(TECH);
      yield* this.wait(0.3);
    }
  }

  *battery() {
    const { stage } = this;
    const [, maintenance] = this.accessPlatforms();
    this.label = 'Batterij naar de brug brengen';
    yield* this.together(this.walk(EXPLORER, centerX(stage.plate)), this.fetchBattery());
    yield* this.walk(TECH, centerX(stage.socketA));
    yield* this.press(TECH);
    this.label = 'Over de brug naar de lier';
    yield* this.walk(EXPLORER, 396);
    yield* this.leap(EXPLORER, stage.bridge);
    yield* this.walk(EXPLORER, stage.bridge.x + stage.bridge.w - 8);
    yield* this.leap(EXPLORER, maintenance, maintenance.x + 30);
    yield* this.walk(EXPLORER, centerX(stage.winch));
    yield* this.press(EXPLORER);
    this.label = 'Batterij en blaster meenemen';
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
    while (stage.phase === 'CHARGE') {
      for (const input of this.inputs) input.interactHeld = true;
      yield;
    }
  }

  *guards() {
    const { stage } = this;
    const { gem } = stage.blaster;
    this.label = 'Bewakers uitschakelen';
    yield* this.together(this.walk(TECH, FIRING_X), this.walk(EXPLORER, COVER_X));
    const defeated = () =>
      stage.miniGuards.length === 2 && stage.guards.every((guard) => guard.state === 'dead');
    while (!defeated()) {
      const tech = this.player(TECH);
      // Only guards on the same floor, to the left of the Tech, can be hit.
      const visible = stage.guards.some(
        (guard) => guard.active && feet(guard) >= FLOOR_Y - 2 && guard.x < tech.x,
      );
      if (tech.facing > 0) this.inputs[TECH].move = -1;
      else if (visible) this.inputs[TECH].shoot = true;
      yield;
    }
    yield;
    if (gem.state !== 'available') return;
    this.label = 'De blauwe diamant pakken';
    yield* this.wait(0.4);
    yield* this.walk(TECH, centerX(gem));
    yield* this.press(TECH);
    yield* this.until(() => gem.state === 'collected');
  }

  *key() {
    const { stage } = this;
    const [access] = this.accessPlatforms();
    this.label = 'De sleutel halen';
    yield* this.climbAccess();
    yield* this.walk(EXPLORER, access.x + 16);
    yield* this.leap(EXPLORER, stage.keyPlatform, centerX(stage.key));
    yield* this.walk(EXPLORER, centerX(stage.key));
    yield* this.press(EXPLORER);
  }

  *exit() {
    const { stage } = this;
    const { door, portalPlatform, exitSteps } = stage;
    this.label = 'Het portaal openen';
    yield* this.together(this.openDoor(), this.walk(TECH, exitSteps[0].x - 40));
    this.label = 'Samen door het portaal';
    for (const step of [...exitSteps, portalPlatform])
      if (!standsOn(this.player(TECH), step)) yield* this.leap(TECH, step);
    yield* this.together(
      this.walk(EXPLORER, centerX(door) - 14),
      this.walk(TECH, centerX(door) + 14),
    );
    while (!stage.exitAnimation) {
      for (const input of this.inputs) input.interactHeld = true;
      yield;
    }
  }

  *openDoor() {
    const { portalPlatform } = this.stage;
    yield* this.walk(EXPLORER, portalPlatform.x - 24);
    yield* this.leap(EXPLORER, portalPlatform, portalPlatform.x + 30);
    yield* this.press(EXPLORER);
  }
}
