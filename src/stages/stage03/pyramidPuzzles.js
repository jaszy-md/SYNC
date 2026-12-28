import { COUNTERWEIGHT as C, SOLAR as S, SECRET as G } from './stage03Layout.js';
import { inReach } from '../../shared/gate/forgottenGate.js';
import { gateSounds } from '../../shared/gate/gateAudio.js';
import { EgyptPuzzlePanel } from './egyptPuzzlePanel.js';
export const available = (s, id) => !s.respawns[id]?.active;
export const using = (s, id, r, a) =>
  available(s, id) &&
  s.players[id].grounded &&
  inReach(s.players[id], r, 25) &&
  !!a[id]?.interactHeld;
export class CounterweightPuzzle {
  liftY = C.lift.y;
  remote = false;
  held = false;
  done = false;
  charge = 0;
  update(dt, s, a) {
    if (!s.entrance.done) return;
    if (this.remote && s.players[0].y + s.players[0].h > C.lift.y) this.remote = false;
    if (a[0].interact && inReach(s.players[0], C.latch)) this.remote = true;
    this.held = this.remote ? using(s, 0, C.latch, a) : using(s, 1, C.winch, a);
    const before = this.liftY;
    this.liftY = Math.max(
      C.ledge.y,
      Math.min(C.lift.y, this.liftY + (this.done || this.held ? -80 : 65) * dt),
    );
    for (const p of s.players)
      if (
        p.grounded &&
        Math.abs(p.y + p.h - before) < 2 &&
        p.x + p.w > C.lift.x &&
        p.x < C.lift.x + C.lift.w
      )
        p.y += this.liftY - before;
    const p = s.players[1];
    if (this.remote && this.held && p.grounded && Math.abs(p.y + p.h - C.ledge.y) < 2) {
      this.charge += dt;
      if (this.charge > 1 && !this.done) {
        this.done = true;
        gateSounds.stone();
        s.checkpoints = [
          { x: 600, y: 2250 },
          { x: 650, y: 2250 },
        ];
      }
    }
  }
}
export class SolarPuzzle {
  done = false;
  awakeAt = null;
  heavy = 0;
  relics = [false, false, false];
  carrier = null;
  panel = null;
  coreUntil = 0;
  mummy = { x: 570, y: 1624 };
  update(dt, s, a) {
    if (!s.counterweight.done) return;
    if (
      this.awakeAt === null &&
      s.players.some((p) => Math.abs(p.y - 1600) < 160 && Math.abs(p.x - 540) < 220)
    ) {
      this.awakeAt = s.time;
      s.saySequence([
        [0, 'The sarcophagus... it is moving!'],
        [1, 'Stay close. I can hold back the curse.'],
      ]);
      gateSounds.stone(2);
    }
    if (a[0].interact && inReach(s.players[0], S.clue)) {
      this.knowledge = true;
      s.say(0, 'The scarab, Ankh and Eye must follow these rings.');
    }
    this.anchor = using(s, 1, S.altar, a);
    if (
      this.relics.every(Boolean) &&
      this.knowledge &&
      a[1].interact &&
      inReach(s.players[1], S.altar) &&
      !this.panel?.solved
    ) {
      this.panel ??= new EgyptPuzzlePanel('altar', () =>
        s.say(0, 'De ringen zijn verbonden. Veranker het altaar; ik laad de staf!'),
      );
      this.panel.visible = true;
      s.panel = this.panel;
    }
    if (this.done) return;
    if (using(s, 1, S.heavy, a)) this.heavy = Math.min(1, this.heavy + dt * 0.3);
    S.relics.forEach((r, i) => {
      if (
        !this.relics[i] &&
        a[1].interact &&
        inReach(s.players[1], r) &&
        (i !== 1 || this.heavy >= 1) &&
        (i !== 2 || using(s, 0, S.bridgeSwitch, a) || this.bridgeOpen)
      ) {
        this.relics[i] = true;
        gateSounds.magic();
        s.say(
          1,
          [
            'Een scarabee!',
            'De Ankh lag achter die zware sarcofaag.',
            'Het Oog van Horus. Jij kunt nu oversteken!',
          ][i],
        );
      }
    });
    if (using(s, 1, S.bridgeSwitch, a) && s.floors.saws[0].frozenUntil > s.time) {
      this.bridgeOpen = true;
    }
    if (
      this.relics[0] &&
      a[1].interactHeld &&
      Math.hypot(s.players[1].x - this.mummy.x, s.players[1].y - this.mummy.y) < 110
    ) {
      this.protectedUntil = s.time + 1;
      if (!this.protectedSeen) {
        this.protectedSeen = true;
        s.say(1, 'De scarabee houdt de vloek op afstand. Blijf achter me!');
      }
    }
    if (
      this.awakeAt !== null &&
      s.time - this.awakeAt > 4 &&
      !this.anchor &&
      s.time > (this.protectedUntil ?? 0)
    ) {
      const target = s.players.reduce((p, q) =>
        Math.abs(q.x - this.mummy.x) < Math.abs(p.x - this.mummy.x) ? q : p,
      );
      this.mummy.x += Math.sign(target.x - this.mummy.x) * dt * 22;
      this.mummy.x = Math.max(500, Math.min(800, this.mummy.x));
      if (Math.abs(target.x - this.mummy.x) < 25 && Math.abs(target.y - this.mummy.y) < 45)
        s.hurt(target.id);
    }
  }
  receiveShot(s) {
    if (this.panel?.solved) {
      this.done = true;
      s.taskCompleted(2);
      s.say(1, 'De vloek is gebroken. De trap naar de top is vrij.');
    }
  }
}
export class SecretPuzzle {
  discovered = false;
  done = false;
  bridge = false;
  reveal = 0;
  liftY = 1940;
  release = 0;
  energized = false;
  update(dt, s, a) {
    if (!s.solar.relics.some(Boolean)) return;
    this.reveal = using(s, 1, G.crack, a)
      ? Math.min(1, this.reveal + dt)
      : Math.max(0, this.reveal - dt);
    if (!this.discovered) return;
    this.bridge = (using(s, 1, G.wheel, a) && s.floors.saws[1].frozenUntil > s.time) || this.done;
    if (!this.done && this.energized && this.bridge && using(s, 0, G.gem, a)) {
      this.release += dt;
      if (this.release > 1.5) {
        this.done = true;
        s.secretAt = s.time;
        s.session.gems.gold = true;
        const p = s.players[0];
        s.rewardFlight = { x: p.x, y: p.y, t: 0 };
        s.saySequence([
          [0, 'The hidden diamond!'],
          [1, 'Together we found the way back.'],
        ]);
        gateSounds.treasure();
      }
    }
    if (this.done) {
      const on = s.players.every(
        (p) => p.grounded && p.x >= 310 && p.x <= 510 && Math.abs(p.y + p.h - this.liftY) < 3,
      );
      if (on && a.every((i) => i.interactHeld)) {
        const before = this.liftY;
        this.liftY = Math.max(1480, this.liftY - dt * 85);
        if (this.liftY === 1480)
          s.checkpoints = [
            { x: 445, y: 1480 },
            { x: 485, y: 1480 },
          ];
        for (const p of s.players) p.y += this.liftY - before;
      }
    }
  }
  receiveShot(s, target) {
    if (target?.kind === 'tomb') {
      if (this.bridge) this.energized = true;
      return;
    }
    if (
      this.reveal > 0.9 &&
      s.players.every((p) => p.x >= 150 && p.x <= 290 && Math.abs(p.y + p.h - 1680) < 4)
    ) {
      this.discovered = true;
      this.discoveredAt = s.time;
      s.checkpoints = [
        { x: 150, y: 2120 },
        { x: 220, y: 2120 },
      ];
      s.say(1, 'De vloer! Houd je vast!');
      gateSounds.stone(1);
    }
  }
}
