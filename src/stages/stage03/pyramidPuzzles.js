import { COUNTERWEIGHT as C, SOLAR as S, SECRET as G } from './stage03Layout.js';
import { inReach } from '../stage02/gate/forgottenGate.js';
import { gateSounds } from '../stage02/gate/gateAudio.js';
export const available = (stage, id) => !stage.respawns?.[id]?.active;
export const using = (stage, id, object, inputs) =>
  available(stage, id) &&
  stage.players[id].grounded &&
  inReach(stage.players[id], object, 24) &&
  !!inputs[id]?.interactHeld;

export class CounterweightPuzzle {
  liftY = 565;
  charge = 0;
  done = false;
  held = false;
  remote=false;
  update(dt, stage, inputs) {
    if(inputs[0].interact && using(stage,0,C.latch,[{...inputs[0],interactHeld:true},inputs[1]])) this.remote=true;
    this.held = this.remote?using(stage,0,C.latch,inputs):using(stage, 1, C.winch, inputs);
    const before = this.liftY;
    this.liftY = Math.max(
      350,
      Math.min(565, this.liftY + (this.done || this.held ? -80 : 65) * dt),
    );
    // Transport riders with the physical platform before the normal collision step.
    for (const p of stage.players)
      if (
        p.grounded &&
        Math.abs(p.y + p.h - before) < 2 &&
        p.x + p.w > C.lift.x &&
        p.x < C.lift.x + C.lift.w
      )
        p.y += this.liftY - before;
    if (this.done) return;
    const p = stage.players[1];
    const latch = this.remote && this.held && this.liftY<=351 && p.grounded && Math.abs(p.y+p.h-350)<2 && p.x>=430;
    this.charge = latch ? Math.min(1, this.charge + dt) : 0;
    if (this.charge >= 1) {
      this.done = true;
      gateSounds.treasure();
      stage.say(1,'De bovenste galerij! Samen verder omhoog.');
    }
  }
}

export class SolarPuzzle {
  shutterOpen = false;
  focused = false;
  matched = 0;
  done = false;
  flareUntil = 0;
  update(_dt, stage, inputs) {
    if (this.done) {
      this.focused = false;
      return;
    }
    if (available(stage, 1) && inputs[1].interact && inReach(stage.players[1], S.shutter))
      this.shutterOpen = !this.shutterOpen;
    this.focused = this.shutterOpen && using(stage, 0, S.reader, inputs);
    if (!available(stage, 1) || !inputs[1].interact) return;
    const dial = S.dials.find((d) => inReach(stage.players[1], d, 18));
    if (!dial) return;
    if (!this.focused) {
      stage.say(1, 'Zonder licht kan ik de volgorde niet zien.');
      return;
    }
    if (dial.symbol !== S.code[this.matched]) {
      this.matched = 0;
      this.flareUntil = stage.time + 1.5;
      stage.say(0, 'De tekens beginnen weer bij het eerste oog!');
      return;
    }
    this.matched++;
    if (this.matched === S.code.length) {
      this.done = true;
      stage.taskCompleted(2);
    }
  }
}

export class SecretPuzzle {
  discovered = false;
  reveal = 0;
  lid = 0;
  charge = 0;
  done = false;
  update(dt, stage, inputs) {
    if (stage.room === 'counterweight') {
      // The unmarked cracked relief and the tiny eye are optional discoveries.
      const exposing = stage.counterweight.done && using(stage, 1, G.crack, inputs);
      this.reveal = exposing ? Math.min(1, this.reveal + dt / 1.5) : Math.max(0, this.reveal - dt);
      if (
        this.reveal >= 1 &&
        (this.discovered || stage.players[0].sizeScale === 0.4) &&
        using(stage, 0, G.seal, inputs)
      ) {
        this.discovered = true;
        stage.goTo('secret');
      }
      return;
    }
    if (stage.room !== 'secret') return;
    const lifting = using(stage, 1, G.wheel, inputs);
    this.lid = Math.max(0, Math.min(1, this.lid + (lifting ? 1 : -1) * dt));
    const collecting =
      !this.done &&
      stage.players[0].sizeScale === 0.4 &&
      this.lid > 0.95 &&
      using(stage, 0, G.gem, inputs) &&
      lifting;
    this.charge = collecting ? this.charge + dt : 0;
    if (this.charge >= 1) {
      this.done = true;
      const p = stage.players[0];
      stage.gemFlight = { color: 'gold', x: p.x + p.w / 2, y: p.y, t: 0 };
      stage.secretAt = stage.time;
      gateSounds.treasure();
      stage.say(0, 'De derde ster! Nu samen terug!');
    }
  }
}
