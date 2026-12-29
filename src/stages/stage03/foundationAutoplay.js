import { ANUBIS } from './anubisConfig.js';
import { GLYPH, glyphSolution } from './entranceGlyph.js';
import { TombAutoplay } from './tomb/tombAutoplay.js';
import { ENTRANCE as E, PLATFORMS, WORLD } from './foundationLayout.js';
// Uses ordinary movement/jump inputs, including real collisions and landing checks.
export class FoundationAutoplay {
  active = true;
  label = 'Samen de ingang openen';
  indices = [0, 0];
  airborne = [false, false];
  constructor(stage) {
    this.platforms = stage?.platforms ?? PLATFORMS;
    if (stage)
      this.indices = stage.players.map((p) => {
        const feet = p.y + p.h;
        if (p.grounded)
          return (
            this.platforms.findIndex(
              (b) => Math.abs(feet - b.y) < 1 && p.x < b.x + b.w && p.x + p.w > b.x,
            ) + 1
          );
        this.airborne[p.id] = true;
        return Math.max(
          0,
          this.platforms.findLastIndex((b) => b.y >= feet),
        );
      });
  }
  get waypoint() {
    return Math.min(...this.indices);
  }
  sample(s) {
    this.elapsed = (this.elapsed ?? 0) + 1 / 120;
    const a = [{ move: 0 }, { move: 0 }];
    const walk = (id, x) => {
      const p = s.players[id];
      a[id].move = Math.abs(p.x - x) > 2 ? Math.sign(x - p.x) : 0;
      return a[id].move === 0 && p.grounded;
    };
    if (!s.entrance.done) {
      const g = s.entrance.glyph;
      if (!g.solved) {
        this.label = 'Samen een hiëroglief herstellen';
        if (walk(1, E.lever.x)) a[1].interact = Math.floor(this.elapsed * 120) % 48 === 0;
        if (g.approaching || (g.autoOpen && g.phase === 'slide' && !g.visible)) return a;
        if (g.visible) {
          if (g.phase === 'choose') {
            if (g.choiceCursor !== 2) a[0].crafting = { x: 1 };
            else a[0].crafting = { primary: true };
            return a;
          }
          if (g.revealAge >= GLYPH.revealDuration && !g.slide) {
            const index = glyphSolution(g.tiles)[0];
            if (index !== undefined) {
              g.cursor = index;
              a[0].crafting = { primary: true };
            }
          }
        } else if (
          walk(0, g.phase === 'slide' ? GLYPH.frame.x + 15 : GLYPH.interaction.x + 5) &&
          g.charge > 0.2
        )
          a[0].interact = true;
      } else {
        this.label = 'Het ontgrendelde kettingwiel draaien';
        if (walk(1, E.wheel.x)) a[1].interactHeld = true;
      }
      return a;
    }
    if (s.scene !== 'interior') {
      this.label = 'Samen door de ingang';
      const ready = [0, 1].map((id) => walk(id, E.gate.x + 5 + id * 36));
      if (ready.every(Boolean)) a[0].interact = true;
      return a;
    }
    if (s.scales && !s.scales.done) {
      this.label = 'De weegschaal van Anubis';
      if (s.panel?.visible) return s.panel.autoplayActions();
      const ready = [0, 1].map((id) => walk(id, ANUBIS.interaction.x + 35 + id * 65));
      if (ready.every(Boolean)) a[0].interact = true;
      return a;
    }
    if (s.scales?.done && !this.platforms.length) {
      this.tomb ??= new TombAutoplay();
      const actions = this.tomb.sample(s);
      this.label = this.tomb.label;
      this.active = !this.tomb.done;
      return actions;
    }
    this.label = 'Springend de verticale basis testen';
    for (let id = 0; id < 2; id++) {
      const p = s.players[id],
        feet = p.y + p.h;
      if (s.tether?.locked(id)) continue;
      if (p.grounded) {
        const support = this.platforms.findIndex(
          (b) => Math.abs(feet - b.y) < 1 && p.x < b.x + b.w && p.x + p.w > b.x,
        );
        if (this.indices[id] > support + 1) {
          this.indices[id] = support + 1;
          this.airborne[id] = false;
        }
      }
      let target = this.platforms[this.indices[id]];
      if (!target) continue;
      const previous = this.indices[id] === 0 ? null : this.platforms[this.indices[id] - 1];
      const dir = previous ? Math.sign(target.x - previous.x) : 1;
      const landing = dir > 0 ? target.x + 30 + id * 40 : target.x + target.w - p.w - 30 - id * 40;
      if (p.grounded && Math.abs(feet - target.y) < 1) {
        this.airborne[id] = false;
        if (walk(id, landing)) this.indices[id]++;
        continue;
      }
      if (!p.grounded) {
        this.airborne[id] = true;
        a[id].move = Math.abs(p.x - landing) > 2 ? Math.sign(landing - p.x) : 0;
        continue;
      }
      if (this.airborne[id]) {
        const support = this.platforms.findIndex(
          (b) => Math.abs(feet - b.y) < 1 && p.x < b.x + b.w && p.x + p.w > b.x,
        );
        this.indices[id] = support + 1;
        this.airborne[id] = false;
        continue;
      }
      const launch = previous
        ? dir > 0
          ? Math.min(previous.x + previous.w - 12, target.x - p.w - 4)
          : Math.max(previous.x - p.w + 12, target.x + target.w + 4)
        : target.x - 80;
      if (walk(id, launch)) {
        a[id].jump = true;
        a[id].move = dir;
        this.airborne[id] = true;
      }
    }
    if (this.indices.every((i) => i === this.platforms.length)) {
      this.active = false;
      this.label = this.platforms.length
        ? 'Top bereikt · testklim klaar'
        : s.scales?.done
          ? 'Task 2 klaar · doorgang vrij'
          : 'Entree klaar · wacht op levelopbouw';
    }
    if (s.players.some((p) => p.y > WORLD.height)) this.label = 'Testklim herstellen';
    return a;
  }
}
