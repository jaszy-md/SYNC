import { using } from './pyramidPuzzles.js';
import { destinationFor } from './stage03Transitions.js';
import { gateSounds } from '../stage02/gate/gateAudio.js';
export const CHAMBER = {
  contacts: [
    { x: 425, y: 530, w: 45, h: 50 },
    { x: 665, y: 530, w: 45, h: 50 },
  ],
  regular: { x: 1060, y: 450, w: 85, h: 130 },
  alternate: { x: 850, y: 450, w: 85, h: 130 },
};
export class DiamondChamber {
  charge = 0;
  unlockedAt = null;
  exitCharge = 0;
  candidate = null;
  update(dt, stage, inputs) {
    const all = ['blue', 'green', 'gold'].every((c) => stage.session.gems[c]);
    if (this.unlockedAt === null) {
      const together = all && CHAMBER.contacts.every((c, id) => using(stage, id, c, inputs));
      this.charge = together ? Math.min(2, this.charge + dt) : 0;
      if (this.charge >= 2) {
        this.unlockedAt = stage.time;
        gateSounds.treasure();
      }
    }
    const ready = this.unlockedAt !== null && stage.time - this.unlockedAt >= 1.5;
    const route = ['regular', ...(ready ? ['alternate'] : [])].find((key) =>
      stage.players.every((p, id) => using(stage, id, CHAMBER[key], inputs)),
    );
    this.exitCharge = route && route === this.candidate ? this.exitCharge + dt : 0;
    this.candidate = route;
    if (this.exitCharge >= 0.8 && !stage.exitAnimation) {
      stage.destination = destinationFor(route, stage.session, stage.routes);
      stage.exitAnimation = { t: 0, duration: 1.2 };
    }
  }
}
