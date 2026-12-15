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
  remote = false;
  update(dt, stage, inputs) {
    if (this.remote && stage.players[0].y + stage.players[0].h > 500) this.remote = false;
    if (
      inputs[0].interact &&
      using(stage, 0, C.latch, [{ ...inputs[0], interactHeld: true }, inputs[1]])
    )
      this.remote = true;
    this.held = this.remote ? using(stage, 0, C.latch, inputs) : using(stage, 1, C.winch, inputs);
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
    const latch =
      this.remote &&
      this.held &&
      this.liftY <= 351 &&
      p.grounded &&
      Math.abs(p.y + p.h - 350) < 2 &&
      p.x >= 430;
    this.charge = latch ? Math.min(1, this.charge + dt) : 0;
    if (this.charge >= 1) {
      this.done = true;
      gateSounds.treasure();
      stage.say(1, 'De bovenste galerij! Samen verder omhoog.');
    }
  }
}

export class SolarPuzzle {
  shutterOpen = true;
  focused = false;
  orientation = 0;
  matched = 0;
  done = false;
  flareUntil = 0;
  wardUntil = 0;
  update(_dt, stage, inputs) {
    if (this.done) {
      this.focused = false;
      return;
    }
    this.focused = using(stage, 1, S.stations[this.matched], inputs);
    if (this.focused && inputs[1].interact) this.orientation = (this.orientation + 1) % 3;
  }
  receiveShot(stage, target) {
    if (this.done || target.index !== this.matched) return;
    const expected = ['sun', 'wave', 'eye'].indexOf(S.code[this.matched]);
    if (!this.focused || this.orientation !== expected) {
      this.flareUntil = stage.time + 1.5;
      stage.say(
        0,
        this.focused
          ? 'De spiegel draagt het verkeerde teken!'
          : 'Veranker de spiegel voordat ik schiet!',
      );
      return;
    }
    this.matched++;
    this.wardUntil = stage.time + 9;
    gateSounds.magic();
    if (this.matched === 3) {
      this.done = true;
      stage.taskCompleted(2);
    } else stage.say(1, 'De sluis is open. Snel samen naar de volgende verdieping!');
  }
}

export class SecretPuzzle {
  discovered = false;
  reveal = 0;
  lid = 0;
  charge = 0;
  matched = 0;
  orientation = 0;
  held = false;
  done = false;
  update(dt, stage, inputs) {
    if (stage.room === 'solar' && stage.solar.done) {
      const exposing = using(stage, 1, G.crack, inputs);
      this.reveal = exposing ? Math.min(1, this.reveal + dt) : Math.max(0, this.reveal - dt);
      return;
    }
    if (stage.room !== 'secret') return;
    this.held = using(stage, 1, G.wheel, inputs);
    if (this.held && inputs[1].interact) this.orientation = (this.orientation + 1) % 3;
    this.lid = Math.max(0, Math.min(1, this.lid + (this.held ? 1 : -1) * dt));
    const collecting =
      !this.done &&
      this.matched === 2 &&
      this.lid > 0.95 &&
      using(stage, 0, G.gem, inputs) &&
      this.held;
    this.charge = collecting ? this.charge + dt : 0;
    if (this.charge >= 1) {
      this.done = true;
      const p = stage.players[0];
      stage.gemFlight = { color: 'gold', x: p.x + p.w / 2, y: p.y, t: 0 };
      stage.secretAt = stage.time;
      gateSounds.treasure();
      stage.say(0, 'De verborgen ster! Houd het deksel nog even vast.');
    }
  }
  receiveShot(stage, target) {
    if (target.kind === 'secret-door') {
      if (this.reveal >= 0.9 && stage.solar.done) {
        this.discovered = true;
        stage.goTo('secret');
      }
      return;
    }
    if (this.done || target.index !== this.matched) return;
    if (this.held && this.lid > 0.95 && this.orientation === [1, 2][this.matched]) {
      this.matched++;
      gateSounds.magic();
    } else stage.say(0, 'De ster wacht op het juiste teken én een open deksel.');
  }
}
