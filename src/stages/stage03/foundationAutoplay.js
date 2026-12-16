import { ENTRANCE as E, TOUR } from './foundationLayout.js';
// Demonstrates only the foundation; it cannot complete removed tasks or award diamonds.
export class FoundationAutoplay {
  active = true;
  label = 'Samen de ingang openen';
  waypoint = 0;
  reached = [false, false];
  sample(s) {
    const a = [{ move: 0 }, { move: 0 }];
    const move = (id, x, y) => {
      const p = s.players[id];
      a[id].move = Math.abs(p.x - x) > 2 ? Math.sign(x - p.x) : 0;
      return a[id].move === 0 && p.grounded && Math.abs(p.y + p.h - y) < 3;
    };
    if (!s.entrance.done) {
      for (const [id, r] of [E.lever, E.wheel].entries())
        if (move(id, r.x, 2600)) a[id].interactHeld = true;
      return a;
    }
    if (s.scene !== 'interior') {
      this.label = 'Samen door de ingang';
      move(0, E.insideX + 25, 2600);
      move(1, E.insideX + 5, 2600);
      return a;
    }
    this.label = 'De lege piramide verkennen';
    const target = TOUR[this.waypoint];
    if (!target) {
      this.active = false;
      this.label = 'Top bereikt · basisverkenning klaar';
      return a;
    }
    for (let id = 0; id < 2; id++)
      this.reached[id] = move(id, target.x + id * (target.offset ?? 30), target.y);
    if (this.reached.every(Boolean)) {
      this.waypoint++;
      this.reached = [false, false];
    }
    return a;
  }
}
