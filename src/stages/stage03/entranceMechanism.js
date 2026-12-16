import { ENTRANCE as E } from './foundationLayout.js';
import { inReach } from '../stage02/gate/forgottenGate.js';
import { gateSounds } from '../stage02/gate/gateAudio.js';
export class EntranceMechanism {
  progress = 0;
  done = false;
  moving = false;
  activePlayers = [false, false];
  openedAt = null;
  update(dt, s, inputs) {
    this.activePlayers = [E.lever, E.wheel].map(
      (r, id) =>
        !s.respawns[id]?.active &&
        s.players[id].grounded &&
        inReach(s.players[id], r, 24) &&
        !!inputs[id]?.interactHeld,
    );
    this.moving = !this.done && this.activePlayers.every(Boolean);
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
