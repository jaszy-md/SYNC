import { ENTRANCE as E } from './stage03Layout.js';
import { using } from './pyramidPuzzles.js';
import { inReach } from '../../shared/gate/forgottenGate.js';
import { EgyptPuzzlePanel } from './egyptPuzzlePanel.js';
import { gateSounds } from '../../shared/gate/gateAudio.js';
export class EntrancePuzzle {
  progress = 0;
  done = false;
  repaired = false;
  carrier = null;
  delivered = [false, false, false];
  knowledge = false;
  panel = null;
  update(dt, s, a) {
    if (this.done) return;
    if (a[0].interact && inReach(s.players[0], E.clue)) {
      this.knowledge = true;
      s.say(0, 'The eye shows which gear belongs in each socket.');
    }
    if (a[1].interact) {
      if (this.carrier !== null && inReach(s.players[1], E.bench)) {
        this.delivered[this.carrier] = true;
        this.carrier = null;
        gateSounds.stone(0.25);
      } else if (this.carrier === null) {
        const i = E.parts.findIndex((r, i) => !this.delivered[i] && inReach(s.players[1], r));
        if (i >= 0) this.carrier = i;
      }
    }
    if (
      this.delivered.every(Boolean) &&
      this.knowledge &&
      a[1].interact &&
      inReach(s.players[1], E.bench) &&
      !this.repaired
    ) {
      this.panel ??= new EgyptPuzzlePanel('mechanism', () => {
        this.repaired = true;
      });
      this.panel.visible = true;
      s.panel = this.panel;
    }
    if (this.repaired && using(s, 1, E.winch, a) && using(s, 0, E.bench, a)) {
      if (this.progress === 0) gateSounds.stone(3);
      this.progress = Math.min(1, this.progress + dt * 0.22);
      if (this.progress >= 1) {
        this.done = true;
        s.taskCompleted(1);
        s.say(1, 'De poort staat open. Loop er samen doorheen.');
        s.checkpoints = [
          { x: 1085, y: 3000 },
          { x: 1120, y: 3000 },
        ];
      }
    }
  }
}
