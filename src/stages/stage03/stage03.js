import { Player } from '../../entities/player/createPlayer.js';
import { createSessionState } from '../../core/gameState.js';
import { drawHealth } from '../../ui/components/healthPortrait.js';
import {
  WORLD,
  ROOMS,
  roomSolids,
  COUNTERWEIGHT as C,
  SOLAR as S,
  SECRET as G,
  ENTRANCE as E,
  roomDoor,
} from './stage03Layout.js';
import { PortalOpening } from '../stage01/portalOpening.js';
import { inReach, setPlayerScale } from '../stage02/gate/forgottenGate.js';
import { overlaps } from '../../core/physics/collision.js';
import { CounterweightPuzzle, SolarPuzzle, SecretPuzzle } from './pyramidPuzzles.js';
import { checkTraps } from './pyramidTraps.js';
import { drawScaledPlayer } from '../stage02/gate/gateView.js';
import { drawTaskBanner, taskLabel } from '../../ui/components/taskBanner.js';
import { drawControlHints } from '../../ui/controlHints.js';
import { drawSpeechBubble } from '../../ui/components/speechBubble.js';
import { drawEgypt } from './stage03View.js';
import { DiamondChamber, CHAMBER } from './diamondChamber.js';
import { STAGE3_ROUTES } from './stage03Transitions.js';
import { gateSounds } from '../stage02/gate/gateAudio.js';
import { egyptAssets } from './egyptAssets.js';
import { Stage3Autoplay } from './stage03Autoplay.js';
import { EntrancePuzzle } from './entrancePuzzle.js';
import { SunStaff, STAFF_STAND } from './sunStaff.js';
import { drawStaff } from './templeMechanismView.js';

export class Stage3 {
  id = 3;
  constructor(
    characters,
    _random,
    session = createSessionState(),
    { routes = STAGE3_ROUTES, assets } = {},
  ) {
    this.session = session;
    this.routes = routes;
    this.assets = { ...egyptAssets, ...assets };
    this.motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.transition = null;
    this.destination = null;
    this.exitAnimation = null;
    this.opening = null;
    this.gemFlight = null;
    this.secretAt = undefined;
    this.chamber = new DiamondChamber();
    this.staff = new SunStaff();
    this.time = 0;
    this.room = 'exterior';
    this.complete = false;
    this.autoplay = null;
    this.entrance = new EntrancePuzzle();
    this.entranceOpen = false;
    this.counterweight = new CounterweightPuzzle();
    this.solar = new SolarPuzzle();
    this.secret = new SecretPuzzle();
    this.secret.done = !!session.gems.gold;
    this.respawns = [null, null];
    this.taskTimes = {};
    this.talk = null;
    this.solids = roomSolids('exterior');
    this.players = characters.map(
      (character, id) =>
        new Player(id, character, { x: 120 + id * 75, y: WORLD.ground - 56 }, { jumpSpeed: 500 }),
    );
    this.health = characters.map(() => ({ value: 4, max: 4, invulnerable: 0 }));
  }
  update(dt, inputs) {
    if (this.opening?.active) return;
    this.time += dt;
    if (this.exitAnimation) {
      this.exitAnimation.t += dt;
      if (this.exitAnimation.t >= this.exitAnimation.duration) this.complete = true;
      return;
    }
    if (this.gemFlight) {
      this.gemFlight.t = Math.min(1, this.gemFlight.t + dt / 1.2);
      if (this.gemFlight.t >= 1) {
        this.session.gems.gold = true;
        this.gemFlight = null;
      }
    }
    for (let id = 0; id < 2; id++) {
      this.health[id].invulnerable = Math.max(0, this.health[id].invulnerable - dt);
      this.respawns[id]?.update(dt * 2);
    }
    if (this.transition) {
      this.transition.t += dt;
      if (this.transition.t >= 0.5 && !this.transition.switched) {
        this.enterRoom(this.transition.room);
        this.transition.switched = true;
      }
      if (this.transition.t >= 1) this.transition = null;
      return;
    }
    if (this.autoplay?.active) inputs = this.autoplay.sample(this);
    if (this.room === 'exterior') {
      this.entrance.update(dt, this, inputs);
      this.solids = roomSolids('exterior');
      if (!this.entrance.done) this.solids.push(roomDoor('exterior'));
    }
    if (this.room === 'counterweight') {
      this.counterweight.update(dt, this, inputs);
      this.solids = roomSolids(this.room, this.counterweight.liftY);
    }
    if (this.room === 'secret' || this.room === 'solar') {
      this.secret.update(dt, this, inputs);
      if (this.room === 'secret') {
        this.solids = roomSolids('secret', 565, this.secret.lid);
        if (overlaps(this.players[0], this.solids.at(-1)) && this.hurt(0)) return;
      }
    }
    if (this.room === 'solar') this.solar.update(dt, this, inputs);
    if (this.room === 'chamber') this.chamber.update(dt, this, inputs);
    this.staff.update(dt, this, inputs);
    if (this.room === 'solar') this.solids = roomSolids(this.room, 565, 0, this.solar.matched);
    this.players.forEach((p, id) => {
      if (!this.respawns[id]?.active) p.update(inputs[id], dt, this.solids, WORLD.width);
      if (p.y > WORLD.height + 20) this.hurt(id);
    });
    if (checkTraps(this)) return;
    if (
      this.room === 'exterior' &&
      this.entranceOpen &&
      this.players.every((p) => inReach(p, roomDoor(this.room)))
    )
      this.goTo('counterweight');
    if (
      this.room === 'counterweight' &&
      this.counterweight.done &&
      this.players.every((p) => inReach(p, roomDoor(this.room)))
    )
      this.goTo('solar');
    if (
      this.room === 'solar' &&
      this.solar.done &&
      this.players.every((p) => inReach(p, roomDoor(this.room)))
    )
      this.goTo('chamber');
    if (
      this.room === 'secret' &&
      this.players.every((p) => inReach(p, G.exit)) &&
      inputs.every((i) => i.interactHeld)
    )
      this.goTo('solar');
  }
  enterRoom(room) {
    if (!ROOMS.includes(room)) throw new Error(`Unknown pyramid room: ${room}`);
    const previous = this.room;
    this.room = room;
    this.staff.shots = [];
    this.players.forEach((p) => {
      if (p.sizeScale) setPlayerScale(p, 1);
    });
    this.solids = roomSolids(room, this.counterweight.liftY, this.secret.lid, this.solar.matched);
    this.players.forEach((p, id) =>
      Object.assign(p, { x: 80 + id * 65, y: 580 - p.h, vx: 0, vy: 0, grounded: true }),
    );
    if (room === 'solar' && previous === 'secret')
      this.players.forEach((p, id) => Object.assign(p, { x: 940 + id * 40, y: 160 - p.h }));
    if (room === 'counterweight' && !this.counterweight.done)
      this.say(1, 'Ik til jou op. Neem jij boven de bediening over?');
    if (room === 'solar' && !this.solar.done)
      this.say(0, 'Die staf hoort bij de spiegels boven ons.');
  }
  goTo(room) {
    this.transition ??= { room, t: 0, switched: false };
  }
  staffTargets() {
    if (this.room === 'solar')
      return this.solar.done
        ? this.secret.reveal > 0
          ? [G.seal]
          : []
        : [S.targets[this.solar.matched]];
    if (this.room === 'secret' && !this.secret.done && this.secret.matched < 2)
      return [G.targets[this.secret.matched]];
    return [];
  }
  onStaffHit(target) {
    if (target.kind === 'solar') this.solar.receiveShot(this, target);
    else this.secret.receiveShot(this, target);
  }
  get weaponOwner() {
    return this.staff.owner;
  }
  startAutoplay() {
    this.reset();
    this.autoplay = new Stage3Autoplay();
  }
  stopAutoplay() {
    this.autoplay = null;
  }
  // Only called by the existing development launcher, never by gameplay.
  devSkip(room) {
    if (['solar', 'secret', 'chamber'].includes(room)) this.counterweight.done = true;
    if (room === 'chamber') this.solar.done = true;
    if (room === 'secret') this.secret.discovered = true;
    this.enterRoom(room);
  }
  taskCompleted(n) {
    this.taskTimes[n] = this.time;
    gateSounds.magic();
  }
  hurt(id) {
    const health = this.health[id];
    if (health.invulnerable > 0 || this.respawns[id]?.active) return false;
    health.value--;
    gateSounds.stone(0.2);
    if (!health.value) {
      this.reset();
      return true;
    }
    const p = this.players[id];
    if (p.sizeScale) setPlayerScale(p, 1);
    let x = 80 + id * 65,
      feet = 580;
    if (this.room === 'solar' && this.solar.matched > 0) {
      const step = S.steps[this.solar.done ? 6 : 2 + (this.solar.matched - 1) * 2];
      x = step.x + 8 + id * 36;
      feet = step.y;
    }
    Object.assign(p, { x, y: feet - p.h, vx: 0, vy: 0, grounded: true });
    health.invulnerable = 2;
    this.respawns[id] = new PortalOpening({ local: true });
    return false;
  }
  say(id, text) {
    this.talk = { id, text, until: this.time + 4 };
  }
  getHintMessage() {
    if (this.room === 'exterior')
      return 'Beklim de buitentreden. De Ankerwachter draait het kettingwiel beneden. De Lichtdrager trekt boven eerst de ooggrendel en daarna de zonnegrendel los zodra de ketting bij dat teken stopt. Houd het wiel vast tot de poort helemaal omhoog is.';
    if (this.room === 'counterweight')
      return 'De Ankerwachter houdt het wiel beneden vast terwijl de Lichtdrager op de lift omhooggaat. Ontwijk de railzaag en neem boven de bediening over met interactie. Laat de lege lift zakken, laat je partner opstappen en houd dan boven de hendel vast om je partner op te halen.';
    if (this.room === 'solar' && !this.solar.done)
      return 'De Lichtdrager pakt beneden de zonnestaf. De Ankerwachter beklimt elke verdieping en houdt de spiegel vast. Tik op interactie om de spiegel te draaien: kies het teken boven het kristal. De Lichtdrager schiet met F (of Ctrl bij de pijltjestoetsen), of X/rechter trigger. Een correct schot opent de sluis en geeft negen seconden bescherming voor de volgende klim. Richt steeds opnieuw samen.';
    if (this.room === 'secret')
      return 'De Ankerwachter houdt beneden het grafwiel vast en kiest eerst water, daarna het oog. De Lichtdrager klimt naar de sterrenogen, schiet beide in die volgorde op terwijl het deksel open is en verzamelt de diamant achter het deksel. Houd de bediening ook vast tot je partner terug is. Verlaat de kamer samen links.';
    return ['blue', 'green', 'gold'].every((c) => this.session.gems[c])
      ? 'Houd allebei het eigen gouden contact vast. Het gouden portaal gaat naar Level 5, het blauwe naar Level 2. Kies samen hetzelfde portaal.'
      : 'Het blauwe portaal brengt jullie samen naar Level 2. De drie diamantplaatsen tonen welke sterren voor de extra route ontbreken.';
  }
  reset() {
    Object.assign(
      this,
      new Stage3(
        this.players.map((p) => p.character),
        undefined,
        this.session,
        { routes: this.routes, assets: this.assets },
      ),
    );
    this.opening = new PortalOpening();
  }
  draw(ctx, debug = false, bindings = []) {
    ctx.save();
    if (this.transition && !this.motion?.matches)
      ctx.translate(
        0,
        (this.transition.t < 0.5 ? -1 : 1) * Math.sin(this.transition.t * Math.PI) * 65,
      );
    drawEgypt(ctx, this);
    this.players.forEach((p, id) => {
      ctx.save();
      ctx.globalAlpha = this.respawns[id]?.active
        ? this.respawns[id].playerOpacity
        : this.opening?.active
          ? this.opening.playerOpacity
          : 1;
      if (this.health[id].invulnerable > 0 && Math.floor(this.time * 12) % 2)
        ctx.globalAlpha *= 0.4;
      drawScaledPlayer(ctx, p);
      if (this.staff.owner === id)
        drawStaff(ctx, p.x + (p.facing > 0 ? p.w + 4 : -4), p.y + 20, this.time, 0.65);
      ctx.restore();
      this.respawns[id]?.draw(ctx, [p]);
    });
    ctx.restore();
    drawHealth(ctx, this);
    if (this.room === 'solar' && this.staff.owner === null) drawStaff(ctx, 140, 536, this.time);
    for (const shot of this.staff.shots) {
      ctx.save();
      ctx.fillStyle = '#fff6b8';
      ctx.shadowColor = '#ffbf4c';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(shot.x, shot.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (this.autoplay?.active) {
      ctx.save();
      ctx.fillStyle = '#0b1725e6';
      ctx.fillRect(325, 615, 550, 30);
      ctx.fillStyle = '#f9dc9e';
      ctx.textAlign = 'center';
      ctx.font = '13px monospace';
      ctx.fillText(`AUTOPLAY · ${this.autoplay.label}`, 600, 635);
      ctx.restore();
    }
    for (const [n, at] of Object.entries(this.taskTimes))
      drawTaskBanner(ctx, { title: taskLabel(n), subtitle: 'COMPLETE!' }, this.time - at, 1200);
    drawControlHints(
      ctx,
      this,
      this.players.flatMap((p) =>
        this.interactionTargets(p.id)
          .filter((t) => inReach(p, t))
          .map((t) => ({
            player: p,
            object: t,
            binding: bindings[p.id] ?? { label: p.id ? 'Enter' : 'E' },
          })),
      ),
    );
    if (this.talk?.until > this.time)
      drawSpeechBubble(
        ctx,
        this.players[this.talk.id],
        this.talk.text,
        Math.min(1, this.talk.until - this.time),
        WORLD,
        { pointer: true },
      );
    if (this.secretAt !== undefined)
      drawTaskBanner(
        ctx,
        { title: 'SECRET TASK', subtitle: 'DERDE DIAMANT!' },
        this.time - this.secretAt,
        1200,
      );
    if (debug) {
      ctx.strokeStyle = '#ff7590';
      this.solids.forEach((s) => ctx.strokeRect(s.x, s.y, s.w, s.h));
    }
    this.opening?.draw(ctx, this.players);
    if (this.transition) {
      ctx.fillStyle = `rgba(10,8,7,${Math.sin(Math.PI * this.transition.t)})`;
      ctx.fillRect(0, 0, 1200, 660);
    }
    if (this.exitAnimation) {
      ctx.fillStyle = `rgba(6,16,24,${Math.min(1, this.exitAnimation.t / 1.2)})`;
      ctx.fillRect(0, 0, 1200, 660);
    }
  }
  interactionTargets(id) {
    if (this.respawns[id]?.active || this.transition || this.exitAnimation) return [];
    if (this.room === 'exterior') return this.entranceOpen ? [] : id === 1 ? [E.winch] : E.locks;
    if (this.room === 'counterweight') return id === 1 ? [C.winch] : [C.latch];
    if (this.room === 'solar')
      return this.solar.done
        ? id === 1
          ? [G.crack]
          : []
        : id === 1
          ? [S.stations[this.solar.matched]]
          : this.staff.owner === null
            ? [STAFF_STAND]
            : [];
    if (this.room === 'secret')
      return id === 1
        ? [G.wheel, G.exit]
        : [...(!this.secret.done && this.secret.matched === 2 ? [G.gem] : []), G.exit];
    if (this.room === 'chamber')
      return [
        ...(this.chamber.unlockedAt === null ? [CHAMBER.contacts[id]] : []),
        CHAMBER.regular,
        ...(this.chamber.unlockedAt !== null ? [CHAMBER.alternate] : []),
      ];
    return [];
  }
}
