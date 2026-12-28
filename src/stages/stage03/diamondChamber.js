import { CHAMBER_LAYOUT as CHAMBER } from './stage03Layout.js';
import { using } from './pyramidPuzzles.js';
import { inReach } from '../../shared/gate/forgottenGate.js';
import { destinationFor } from './stage03Transitions.js';
import { EgyptPuzzlePanel } from './egyptPuzzlePanel.js';
import { gateSounds } from '../../shared/gate/gateAudio.js';
export { CHAMBER };
export class DiamondChamber {
  unlockedAt = null;
  panel = null;
  knowledge = false;
  anchor = false;
  exitCharge = 0;
  candidate = null;
  update(dt, s, a) {
    if (!s.entrance.done || !s.solar.done) return;
    this.anchor = using(s, 1, CHAMBER.mechanism, a);
    if (a[0].interact && inReach(s.players[0], CHAMBER.clue)) this.knowledge = true;
    if (
      this.knowledge &&
      ['blue', 'green', 'gold'].every((c) => s.session.gems[c]) &&
      this.unlockedAt === null &&
      a[1].interact &&
      inReach(s.players[1], CHAMBER.mechanism) &&
      !this.panel?.solved
    ) {
      this.panel ??= new EgyptPuzzlePanel('diamonds', () =>
        s.say(0, 'The three worlds are connected. Anchor the rings!'),
      );
      this.panel.visible = true;
      s.panel = this.panel;
    }
    const route = [
      'regular',
      ...(this.unlockedAt !== null && s.time - this.unlockedAt > 2 ? ['alternate'] : []),
    ].find((k) =>
      s.players.every(
        (p) =>
          p.x + p.w / 2 >= CHAMBER[k].x &&
          p.x + p.w / 2 <= CHAMBER[k].x + CHAMBER[k].w &&
          Math.abs(p.y + p.h - 760) < 5,
      ),
    );
    this.exitCharge = route && route === this.candidate ? this.exitCharge + dt : 0;
    this.candidate = route;
    if (this.exitCharge > 0.8) {
      s.destination = destinationFor(route, s.session, s.routes);
      s.exitAnimation = { t: 0, duration: route === 'alternate' ? 11 : 1.5, line: -1 };
      gateSounds.magic();
    }
  }
  receiveShot(s) {
    if (
      this.anchor &&
      this.panel?.solved &&
      ['blue', 'green', 'gold'].every((c) => s.session.gems[c])
    ) {
      this.unlockedAt = s.time;
      gateSounds.treasure();
    }
  }
}
