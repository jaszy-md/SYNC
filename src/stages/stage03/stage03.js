import { Player } from '../../entities/player/createPlayer.js';
import { createSessionState } from '../../core/gameState.js';
import { drawHealth } from '../../ui/components/healthPortrait.js';
import {
  WORLD,
  ROOMS,
  roomSolids,
  door,
  COUNTERWEIGHT as C,
  SOLAR as S,
  SECRET as G,
  ENTRANCE as E,
} from './stage03Layout.js';
import { PortalOpening } from '../stage01/portalOpening.js';
import { inReach, setPlayerScale, sizedRect } from '../stage02/gate/forgottenGate.js';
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
    this.time = 0;
    this.room = 'exterior';
    this.complete = false;
    this.autoplay = null;
    this.entryHold = 0;
    this.entrance=new EntrancePuzzle();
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
    if(this.room==='exterior') this.entrance.update(dt,this,inputs);
    if (this.room === 'counterweight') {
      this.counterweight.update(dt, this, inputs);
      this.solids = roomSolids(this.room, this.counterweight.liftY);
    }
    if (this.room === 'counterweight' || this.room === 'secret') {
      const p = this.players[0],
        rune = this.room === 'secret' ? G.rune : C.rune;
      if (inputs[0].interact && !this.respawns[0]?.active && inReach(p, rune)) {
        const scale = p.sizeScale === 0.4 ? 1 : 0.4;
        if (!this.solids.some((s) => overlaps(sizedRect(p, scale), s))) {
          setPlayerScale(p, scale);
          gateSounds.magic();
        }
      }
      this.secret.update(dt, this, inputs);
      if (this.room === 'secret') {
        this.solids = roomSolids('secret', 565, this.secret.lid);
        if (overlaps(this.players[0], this.solids[2]) && this.hurt(0)) return;
      }
    }
    if (this.room === 'solar') this.solar.update(dt, this, inputs);
    if (this.room === 'chamber') this.chamber.update(dt, this, inputs);
    this.players.forEach((p, id) => {
      if (!this.respawns[id]?.active) p.update(inputs[id], dt, this.solids, WORLD.width);
    });
    checkTraps(this);
    if (this.room === 'exterior' && !this.entranceOpen) {
      const together = this.players.every(
        (p, id) =>
          p.grounded &&
          p.x + p.w / 2 >= 900 + id * 115 &&
          p.x + p.w / 2 <= 948 + id * 115 &&
          false,
      );
      this.entryHold = together ? Math.min(1, this.entryHold + dt) : 0;
      if (this.entryHold >= 1) {
        this.entranceOpen = true;
        gateSounds.stone();
      }
    }
    if (
      this.room === 'exterior' &&
      this.entranceOpen &&
      this.players.every((p) => inReach(p, door))
    )
      this.goTo('counterweight');
    if (
      this.room === 'counterweight' &&
      this.counterweight.done &&
      this.players.every((p) => inReach(p, door))
    )
      this.goTo('solar');
    if (this.room === 'solar' && this.solar.done && this.players.every((p) => inReach(p, door)))
      this.goTo('chamber');
    if (
      this.room === 'secret' &&
      this.players.every((p) => inReach(p, G.exit)) &&
      inputs.every((i) => i.interactHeld)
    )
      this.goTo('counterweight');
  }
  enterRoom(room) {
    if (!ROOMS.includes(room)) throw new Error(`Unknown pyramid room: ${room}`);
    this.room = room;
    this.players.forEach((p) => {
      if (p.sizeScale) setPlayerScale(p, 1);
    });
    this.solids = roomSolids(room, this.counterweight.liftY, this.secret.lid);
    this.players.forEach((p, id) =>
      Object.assign(p, { x: 80 + id * 65, y: 580 - p.h, vx: 0, vy: 0, grounded: true }),
    );
    if (room === 'counterweight' && !this.counterweight.done)
      this.say(1, 'Dat wiel is zwaar. Stap jij op de lift?');
    if (room === 'solar' && !this.solar.done)
      this.say(0, 'Bovenaan staat een oog. Kun jij de zonneschuif openen?');
  }
  goTo(room) {
    this.transition ??= { room, t: 0, switched: false };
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
    Object.assign(p, { x: 80 + id * 65, y: 580 - p.h, vx: 0, vy: 0, grounded: true });
    health.invulnerable = 2;
    this.respawns[id] = new PortalOpening({ local: true });
    return false;
  }
  say(id, text) {
    this.talk = { id, text, until: this.time + 4 };
  }
  getHintMessage() {
    if (this.room === 'exterior')
      return 'De twee tekens in het zand horen bij jullie krachten. Houd allebei interactie vast op je eigen teken. Loop daarna samen de donkere ingang in.';
    if (this.room === 'counterweight')
      return 'Strength houdt het zware wiel vast. Agility rijdt mee op de lift, krimpt bij het blauwe oog en kruipt door de smalle spleet. Houd achter de spleet de grendel vast terwijl Strength blijft draaien. Daarna kunnen jullie samen verder.';
    if (this.room === 'solar')
      return 'Strength opent de zware zonneschuif links. Agility klimt naar het oog bovenaan en houdt interactie vast: lees de lichttekens aan je partner voor. Strength kiest beneden de tekens in die volgorde. Het licht houdt de vloer veilig, maar let ook op het stof onder de vallende steen. Een verkeerde keuze ontregelt de vloer kort.';
    if (this.room === 'secret')
      return 'Strength houdt het zware grafdeksel omhoog met het wiel. Agility krimpt bij het oog, kruipt onder de lage boog en verzamelt de ster achter het deksel. Houd het wiel ook op de terugweg vast. Verlaat de kamer samen via de deur links.';
    if (this.room === 'chamber')
      return ['blue', 'green', 'gold'].every((c) => this.session.gems[c])
        ? 'Drie sterren verzameld. Houd ieder een gouden contact vast om ze in het mechanisme te plaatsen. Kies daarna samen een portaal: blauw naar Level 2 of goud naar Level 5.'
        : 'Het blauwe portaal brengt jullie verder naar Level 2. Het driesterrenmechanisme is een extra route voor wie alle drie de diamanten heeft. Houd samen interactie vast in het blauwe portaal.';
    return 'Onderzoek de oude mechanismen samen.';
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
      ctx.restore();
      this.respawns[id]?.draw(ctx, [p]);
    });
    drawHealth(ctx, this);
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
    if (this.room === 'exterior')
      return this.entranceOpen ? [] : [{ x: 900 + id * 115, y: 570, w: 48, h: 10 }];
    if (this.room === 'counterweight')
      return id === 1
        ? [C.winch]
        : [
            C.rune,
            ...(!this.counterweight.done ? [C.latch] : []),
            ...(this.secret.reveal > 0 ? [G.seal] : []),
          ];
    if (this.room === 'solar')
      return this.solar.done ? [] : id === 0 ? [S.reader] : [S.shutter, ...S.dials];
    if (this.room === 'secret')
      return id === 1 ? [G.wheel, G.exit] : [G.rune, ...(!this.secret.done ? [G.gem] : []), G.exit];
    if (this.room === 'chamber')
      return [
        ...(this.chamber.unlockedAt === null ? [CHAMBER.contacts[id]] : []),
        CHAMBER.regular,
        ...(this.chamber.unlockedAt !== null ? [CHAMBER.alternate] : []),
      ];
    return [];
  }
}
