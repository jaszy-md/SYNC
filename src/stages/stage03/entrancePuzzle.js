import { ENTRANCE as E } from './stage03Layout.js';
import { using } from './pyramidPuzzles.js';
import { inReach } from '../stage02/gate/forgottenGate.js';
export class EntrancePuzzle {
  progress = 0;
  released = 0;
  held = false;
  done = false;
  update(dt, stage, inputs) {
    if (this.done) return;
    this.held = using(stage, 1, E.winch, inputs);
    const stop = [0.4, 0.75, 1][this.released];
    const base = [0, 0.4, 0.75][this.released];
    this.progress = Math.min(stop, Math.max(base, this.progress + (this.held ? 0.22 : -0.1) * dt));
    if (
      this.released < 2 &&
      this.held &&
      this.progress >= stop - 0.001 &&
      inputs[0].interact &&
      inReach(stage.players[0], E.locks[this.released], 20) &&
      stage.players[0].grounded
    )
      this.released++;
    if (this.progress >= 1) {
      this.done = true;
      stage.entranceOpen = true;
      stage.taskCompleted(1);
    }
  }
}
