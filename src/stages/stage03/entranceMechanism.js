import { ENTRANCE as E } from './foundationLayout.js';
import { inReach } from '../../shared/gate/forgottenGate.js';
import { gateSounds } from '../../shared/gate/gateAudio.js';
import { EntranceGlyph, GLYPH } from './entranceGlyph.js';
import { EntranceFailure } from './entranceFailure.js';
export class EntranceMechanism {
  glyph = new EntranceGlyph();
  progress = 0;
  done = false;
  moving = false;
  activePlayers = [false, false];
  openedAt = null;
  failure = null;
  update(dt, s, inputs) {
    if (s.scene !== 'exterior' || this.done) return;
    const available = (id, r) =>
      !s.respawns[id]?.active && s.players[id].grounded && inReach(s.players[id], r, 24);
    const helperNear =
      available(1, E.lever) && s.powers.definitions[1].id === 'mechanical-strength';
    if (inputs[0]?.interact && (available(0, E.lever) || available(0, E.wheel)))
      s.say(0, 'Dit is te zwaar voor mij!');
    if (inputs[1]?.interact && available(1, GLYPH.interaction))
      s.say(1, 'Ik kan deze hiërogliefen niet lezen.');
    if (inputs[1]?.interact && available(1, E.wheel) && !this.glyph.solved)
      s.say(1, 'Het wiel zit op slot. Eerst het juiste zegel.');
    this.glyph.update(dt, s, inputs, helperNear);
    if (this.glyph.result && this.glyph.result !== 'hare') {
      this.failure = new EntranceFailure(this.glyph.result, s);
      return;
    }
    if (!this.glyph.solved) {
      this.activePlayers = [helperNear && !!inputs[1]?.interact, false];
      this.moving = false;
      if (
        available(0, GLYPH.interaction) &&
        inputs[0]?.interact &&
        !this.glyph.visible &&
        this.glyph.charge <= 0.15
      )
        s.say(0, 'Blijf de blauwe hendel pompen, dan kan ik de tekens verschuiven.');
      return;
    }
    this.activePlayers = [false, available(1, E.wheel) && !!inputs[1]?.interactHeld];
    this.moving = this.activePlayers[1];
    if (!this.moving) return;
    if (this.progress === 0) gateSounds.stone(3);
    this.progress = Math.min(1, this.progress + dt / 3.6);
    if (this.progress >= 1) {
      this.done = true;
      this.openedAt = s.time;
      s.say(1, 'De steen is geborgd. We kunnen naar binnen.');
    }
  }
}
