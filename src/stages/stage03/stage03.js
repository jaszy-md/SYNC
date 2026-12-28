import { anubisAssets } from './anubisAssets.js';
import { preloadEntrancePhotos } from './entrancePhotoAssets.js';
import { DoorSpikeTrap, SpikeDeath, partnerRespawn } from './doorSpikeTrap.js';
import { PyramidAtmosphere, drawPyramidAtmosphere } from './pyramidAtmosphere.js';
import { drawAnubisSpeech } from './scalesOfAnubis.js';
import { ScalesOfAnubis } from './scalesOfAnubis.js';
import { ANUBIS } from './anubisConfig.js';
import { PyramidTether } from './pyramidTether.js';
import { PyramidDoorTransition, ENTRY_PARKING, EXIT_PARKING } from './pyramidDoorTransition.js';
import { EGYPT_POWERS } from './egyptPowers.js';
import { EgyptEnergy, drawEgyptEnergy } from './egyptEnergy.js';
import {
  applyStrengthPresentation,
  characterSpeechAnchor,
  drawPowerReception,
  strengthScale,
} from './egyptPowerPresentation.js';
import { Player } from '../../entities/player/createPlayer.js';
import { createSessionState } from '../../core/gameState.js';
import {
  WORLD,
  ENTRANCE as E,
  LEVELS,
  foundationSolids,
  resolvePyramidWalls,
} from './foundationLayout.js';
import { PyramidCamera } from './pyramidCamera.js';
import { EntranceHare, drawEntranceHare } from './entranceHare.js';
import { EntranceMechanism } from './entranceMechanism.js';
import { GLYPH } from './entranceGlyph.js';
import { entranceHint } from './entranceHints.js';
import { FoundationAutoplay } from './foundationAutoplay.js';
import { drawFoundation } from './foundationView.js';
import { egyptAssets } from './egyptAssets.js';
import { STAGE3_ROUTES, destinationFor } from './stage03Transitions.js';
import { drawHealth } from '../../ui/components/healthPortrait.js';
import { drawSpeechBubble } from '../../ui/components/speechBubble.js';
import { drawControlHints, tipLift } from '../../ui/controlHints.js';
import { inReach } from '../../shared/gate/forgottenGate.js';
import { drawTaskBanner, taskLabel } from '../../ui/components/taskBanner.js';
import { PortalOpening } from '../../shared/portal/portalOpening.js';
import { gateSounds } from '../../shared/gate/gateAudio.js';
import { HiddenTomb, TOMB_POINTS } from './tomb/hiddenTomb.js';
import { preloadTombImages } from './tomb/tombImages.js';
import { drawTombFront, drawTombOverlay } from './tomb/tombView.js';
import { ENTRY as TOMB_ENTRY } from './tomb/tombLayout.js';

// Stage 03 foundation with its first cooperative Anubis task. Other puzzle modules stay inactive.
export class Stage3 {
  id = 3;
  constructor(
    characters,
    random,
    session = createSessionState(),
    {
      routes = STAGE3_ROUTES,
      assets,
      powerDefinitions = EGYPT_POWERS,
      platforms = [],
      scalesEnabled = true,
    } = {},
  ) {
    this.session = session;
    void preloadEntrancePhotos();
    void preloadTombImages();
    this.tomb = new HiddenTomb(session, random);
    this.routes = routes;
    this.platforms = [...platforms];
    this.scalesEnabled = scalesEnabled;
    this.scales = scalesEnabled ? new ScalesOfAnubis() : null;
    this.atmosphere = new PyramidAtmosphere();
    this.doorSpikes = new DoorSpikeTrap();
    this.assets = { ...egyptAssets, ...anubisAssets, ...assets };
    this.motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.players = characters.map(
      (c, id) => new Player(id, c, { x: 120 + id * 65, y: WORLD.ground - 56 }, { jumpSpeed: 500 }),
    );
    this.health = characters.map(() => ({ value: 4, max: 4, invulnerable: 0 }));
    this.respawns = [null, null];
    this.respawnView = null;
    this.inside = [false, false];
    this.scene = 'exterior';
    this.doorTransition = null;
    this.tether = new PyramidTether();
    this.time = 0;
    this.room = 'exterior';
    this.complete = false;
    this.transition = null;
    this.exitAnimation = null;
    this.destination = null;
    this.opening = null;
    this.autoplay = null;
    this.taskTimes = {};
    this.secretAt = undefined;
    this.rewardFlight = null;
    this.panel = null;
    this.talk = null;
    this.talkQueue = [];
    this.talkUntil = 0;
    this.powers = { granted: false, definitions: powerDefinitions };
    this.energy = new EgyptEnergy();
    this.entrance = new EntranceMechanism();
    this.hare = new EntranceHare();
    this.solids = foundationSolids(this.entrance, this.scene, this.platforms);
    this.camera = new PyramidCamera(this.players, {
      width: WORLD.width,
      top: WORLD.top,
      bottom: WORLD.ground + 120,
    });
    this.renderFraction = 1;
    this.checkpointLevel = 0;
    this.checkpoints = [
      { x: 120, y: WORLD.ground },
      { x: 185, y: WORLD.ground },
    ];
    this.capturePreviousFrame();
  }
  capturePreviousFrame() {
    this.previousFrame = {
      x: this.camera.x,
      y: this.camera.y,
      players: this.players.map((p) => ({ x: p.x, y: p.y, h: p.h })),
    };
  }
  setRenderFraction(alpha) {
    this.renderFraction = Math.max(0, Math.min(1, alpha));
  }
  presentationFrame() {
    const t = this.renderFraction,
      prev = this.previousFrame,
      lerp = (a, b) => a + (b - a) * t;
    const frame = Object.create(this);
    frame.camera = Object.assign(Object.create(this.camera), {
      x: lerp(prev.x, this.camera.x),
      y: lerp(prev.y, this.camera.y),
    });
    frame.players = this.players.map((p, id) =>
      Object.assign(Object.create(Object.getPrototypeOf(p)), p, {
        x: lerp(prev.players[id].x, p.x),
        y: lerp(prev.players[id].y, p.y),
        h: lerp(prev.players[id].h, p.h),
      }),
    );
    return frame;
  }
  get crafting() {
    return this.entrance.glyph.busy ? this.entrance.glyph : this.panel;
  }
  get worldInteraction() {
    const g = this.entrance.glyph;
    return this.scene === 'exterior' &&
      !this.entrance.failure &&
      !g.solved &&
      g.canRead(this) &&
      g.near(this)
      ? g
      : null;
  }
  get weaponOwner() {
    return this.tomb.staff.owner;
  }
  get gauntletOwner() {
    return this.tomb.gauntletOwner;
  }
  get gemFlight() {
    return this.rewardFlight
      ? { ...this.camera.point(this.rewardFlight), color: 'gold', t: this.rewardFlight.t }
      : null;
  }
  update(dt, inputs) {
    if (this.opening?.active) return;
    this.capturePreviousFrame();
    this.time += dt;
    this.hare.update(dt, this);
    if (this.doorTransition) {
      this.doorTransition.update(dt, this);
      if (!this.doorTransition.active) this.doorTransition = null;
      return;
    }
    inputs = this.autoplay?.active ? this.autoplay.sample(this) : inputs;
    inputs = [0, 1].map((id) => ({ move: 0, ...inputs?.[id] }));
    for (let id = 0; id < 2; id++) {
      this.health[id].invulnerable = Math.max(0, this.health[id].invulnerable - dt);
      this.respawns[id]?.update(dt * 2);
    }
    if (this.entrance.failure) {
      this.entrance.failure.update(dt, this, inputs);
      this.updateRespawnView(dt);
      return;
    }
    if (this.tomb.begin(dt, this, inputs)) return;
    if (this.tomb.area) {
      this.updateTomb(dt, inputs);
      return;
    }
    if (this.panel?.visible) {
      this.scales.update(dt, this, inputs);
      return;
    }
    if (this.talkQueue.length && this.time >= this.talkUntil) this.say(...this.talkQueue.shift());
    this.energy.update(dt, this);
    if (this.powers.granted) this.entrance.update(dt, this, inputs);
    if (this.entrance.failure) return;
    if (this.entrance.glyph.approaching) {
      const target = GLYPH.frame.x + 15,
        p = this.players[0];
      inputs[0] = {
        ...inputs[0],
        move: Math.abs(target - p.x) > 2 ? Math.sign(target - p.x) : 0,
        jump: false,
        crouch: false,
        interact: false,
        shoot: false,
      };
    } else if (this.entrance.glyph.visible && this.entrance.glyph.phase === 'choose')
      inputs[0] = { ...inputs[0], move: 0, jump: false, crouch: false };
    else if (this.entrance.glyph.visible) inputs[0] = { ...inputs[0], jump: false, crouch: false };
    if (
      this.entrance.done &&
      this.players.every((p) => this.atDoor(p)) &&
      inputs.some((a) => a.interact)
    ) {
      this.doorTransition = new PyramidDoorTransition(
        this.scene === 'exterior' ? 'interior' : 'exterior',
      );
      return;
    }
    if (this.scene === 'interior' && this.scales) {
      this.atmosphere.update(dt, this);
      this.scales.update(dt, this, inputs);
      if (this.panel?.visible) return;
    }
    this.solids = foundationSolids(this.entrance, this.scene, this.platforms);
    if (this.scene === 'interior' && this.scales) this.solids.push(...this.scales.solids);
    for (const p of this.players) {
      if (!this.respawns[p.id]?.active && !this.tether.locked(p.id)) {
        p.update(inputs[p.id], dt, this.solids, WORLD.width);
        if (this.inside[p.id]) resolvePyramidWalls(p);
      }
      if (p.y > WORLD.height && this.hurt(p.id)) return;
    }
    this.doorSpikes.update(dt, this);
    if (this.inside.every(Boolean)) {
      if (this.checkpoints[0].x < E.innerGate.x)
        this.checkpoints = [
          { x: ENTRY_PARKING[0], y: WORLD.ground },
          { x: ENTRY_PARKING[1], y: WORLD.ground },
        ];
      for (let i = this.checkpointLevel + 1; i < LEVELS.length; i++)
        if (this.players.every((p) => p.grounded && Math.abs(p.y + p.h - LEVELS[i]) < 3)) {
          const floor = this.platforms
            .filter((r) => r.y === LEVELS[i] && r.w > 120)
            .sort((a, b) => b.w - a.w)[0];
          if (!floor) continue;
          this.checkpointLevel = i;
          this.checkpoints = [0, 1].map((id) => ({
            x: floor.x + floor.w / 2 - 30 + id * 60,
            y: floor.y,
          }));
        }
    }
    this.updateRewardFlight(dt);
    if (this.updateRespawnView(dt)) return;
    this.tether.update(dt, this);
    if (this.tether.view) {
      const below = this.tether.pull
        ? this.players[this.tether.pull.anchor]
        : this.tether.laggard(this);
      this.camera.followBelow(dt, below, this.tether.view);
    } else this.camera.update(dt, this.players, inputs);
  }
  // Rooms above the Anubis hall. Each fits one screen, so no tether or following camera.
  updateTomb(dt, inputs) {
    this.solids = this.tomb.solids;
    if (this.talkQueue.length && this.time >= this.talkUntil) this.say(...this.talkQueue.shift());
    inputs = this.tomb.adjustInputs(this, inputs);
    for (const p of this.players) {
      if (this.respawns[p.id]?.active) continue;
      p.update(inputs[p.id], dt, this.solids, WORLD.width);
      // The top is open air: only its own edges hold the players there.
      if (this.tomb.area !== 'summit') resolvePyramidWalls(p);
    }
    this.atmosphere.update(dt, this);
    this.tomb.update(dt, this, inputs);
    this.updateRewardFlight(dt);
  }
  updateRewardFlight(dt) {
    if (!this.rewardFlight) return;
    this.rewardFlight.t += dt / 1.5;
    if (this.rewardFlight.t >= 1) this.rewardFlight = null;
  }
  atDoor(p) {
    const door = this.scene === 'interior' ? E.innerGate : E.gate;
    return (
      p.grounded &&
      !this.respawns[p.id]?.active &&
      p.x >= door.x + 2 &&
      p.x + p.w <= door.x + door.w - 2 &&
      Math.abs(p.y + p.h - WORLD.ground) < 3
    );
  }
  beginRespawnView(id) {
    this.respawnView = { id, elapsed: 0 };
    this.tether.reset();
    this.camera.focus = id;
    this.camera.velocityX = 0;
    this.camera.velocityY = 0;
    this.camera.fallFollow = 0;
    this.camera.lastMoves = [0, 0];
  }
  updateRespawnView(dt) {
    if (!this.respawnView) return false;
    this.tether.reset();
    this.respawnView.elapsed += dt;
    const settled = this.camera.followRespawn(dt, this.players);
    if (
      !this.respawns.some((r) => r?.active) &&
      ((settled && this.respawnView.elapsed > 0.5) || this.respawnView.elapsed > 3)
    )
      this.respawnView = null;
    return true;
  }
  arriveThroughDoor(target) {
    this.tether.reset();
    const slots = target === 'interior' ? ENTRY_PARKING : EXIT_PARKING;
    this.players.forEach((p, id) =>
      Object.assign(p, { x: slots[id], y: WORLD.ground - p.h, vx: 0, vy: 0, grounded: true }),
    );
    this.inside = [target === 'interior', target === 'interior'];
    this.checkpoints = slots.map((x) => ({ x, y: WORLD.ground }));
    this.checkpointLevel = 0;
    this.solids = foundationSolids(this.entrance, target, this.platforms);
  }
  say(id, text) {
    this.talk = { id, text };
    this.talkUntil = this.time + 4;
  }
  saySequence(lines) {
    this.talkQueue = lines.slice(1);
    this.say(...lines[0]);
  }
  taskCompleted(n) {
    this.taskTimes[n] = this.time;
    gateSounds.treasure();
  }
  // Reward of the hidden chamber above.
  collectDiamond(point) {
    this.session.gems.gold = true;
    this.secretAt = this.time;
    this.rewardFlight = { ...point, t: 0 };
  }
  hurt(id, { spikeDeath = false } = {}) {
    const h = this.health[id];
    if (h.invulnerable > 0 || this.respawns[id]?.active) return false;
    h.value--;
    gateSounds.stone(0.2);
    if (spikeDeath) {
      const p = this.players[id];
      Object.assign(p, { vx: 0, vy: 0, grounded: true, interactPoseMs: 0, shootPoseMs: 0 });
      h.invulnerable = 2;
      this.tether.reset();
      this.respawns[id] = new SpikeDeath(() => {
        if (h.value <= 0) {
          this.reset();
          return;
        }
        const cp = partnerRespawn(this, id);
        Object.assign(p, { x: cp.x, y: cp.y - p.h, vx: 0, vy: 0, grounded: true });
        this.inside[id] = this.scene === 'interior';
        h.invulnerable = 2;
        this.respawns[id] = new PortalOpening({ local: true });
        this.beginRespawnView(id);
        this.capturePreviousFrame();
      });
      return false;
    }
    if (h.value <= 0) {
      this.reset();
      return true;
    }
    const p = this.players[id],
      cp = this.checkpoints[id];
    Object.assign(p, { x: cp.x, y: cp.y - p.h, vx: 0, vy: 0, grounded: true });
    this.inside[id] = this.scene === 'interior';
    h.invulnerable = 2;
    this.respawns[id] = new PortalOpening({ local: true });
    this.beginRespawnView(id);
    return false;
  }
  reset() {
    const characters = this.players.map((p) => p.character),
      { gold } = this.session.gems;
    Object.assign(
      this,
      new Stage3(characters, undefined, this.session, {
        routes: this.routes,
        platforms: this.platforms,
        scalesEnabled: this.scalesEnabled,
        assets: this.assets,
        powerDefinitions: this.powers.definitions,
      }),
    );
    // Losing all health is no new attempt: only choosing the stage again clears the diamond.
    this.session.gems.gold = gold;
    this.opening = new PortalOpening();
  }
  // Pause menu: the task that skipTask() completes, or null when there is nothing to skip.
  get currentTask() {
    if (this.complete || this.doorTransition || this.entrance.failure) return null;
    if (!this.entrance.done) return 'de ingang openen';
    if (this.scales && !this.scales.done) return 'de weegschaal van Anubis';
    return this.tomb.currentTask;
  }
  skipTask() {
    if (!this.currentTask) return;
    this.stopAutoplay();
    if (!this.entrance.done) {
      this.openEntrance();
      this.entrance.openedAt = this.time;
      this.talkQueue = [];
      this.say(1, 'De steen is geborgd. We kunnen naar binnen.');
      return;
    }
    this.respawns = [null, null];
    this.respawnView = null;
    this.tether.reset();
    if (this.scene === 'exterior') this.enterRoom('lower');
    if (this.scales && !this.scales.done) {
      if (this.scales.panel) {
        this.scales.panel.close();
        this.scales.panel.visible = false;
      }
      this.scales.done = true;
      this.taskCompleted(1);
      return;
    }
    if (this.scales) {
      this.scales.gateProgress = 1;
      this.scales.upperDoorActivated = true;
    }
    this.tomb.skipTask(this);
  }
  openEntrance() {
    this.energy.state = 'done';
    this.energy.grant(this);
    this.entrance.glyph.solved = true;
    this.entrance.glyph.close();
    this.entrance.progress = 1;
    this.entrance.done = true;
    this.solids = foundationSolids(this.entrance, this.scene, this.platforms);
  }
  // Pause menu, with the code: counts as played to the end, with the gold diamond and the
  // items that later levels rely on.
  skipStage() {
    this.stopAutoplay();
    this.session.gems.gold = true;
    this.tomb.giveItems();
    const all = Object.values(this.session.gems).every(Boolean);
    this.destination = destinationFor(all ? 'alternate' : 'regular', this.session, this.routes);
  }
  // What a refresh keeps: finished tasks, items and the room where the players are.
  saveProgress() {
    return {
      entrance: this.entrance.done,
      inside: this.scene === 'interior',
      scales: !!this.scales?.done,
      diamond: this.session.gems.gold,
      tomb: this.tomb.saveProgress(),
    };
  }
  restoreProgress({ entrance, inside, scales, diamond, tomb }) {
    // The constructor takes this diamond away, because it normally starts a new attempt.
    this.session.gems.gold = diamond === true;
    if (!entrance) return;
    this.openEntrance();
    if (!inside && !scales) return;
    this.enterRoom('lower');
    if (!scales || !this.scales) return;
    this.scales.done = true;
    this.scales.gateProgress = 1;
    this.tomb.restoreProgress(this, tomb ?? {});
  }
  // Checkpoints for development, a refresh and skipTask(); normal traversal never calls this method.
  enterRoom(room) {
    const beamPoint = (index, offset) =>
      this.platforms[index]
        ? [this.platforms[index].x + offset, this.platforms[index].y]
        : [920, WORLD.ground];
    const points = {
      exterior: [120, WORLD.ground],
      lower: [920, 2600],
      middle: beamPoint(19, 40),
      upper: beamPoint(this.platforms.length - 1, 30),
      counterweight: beamPoint(9, 30),
      solar: beamPoint(19, 30),
      secret: [920, 2600],
      chamber: beamPoint(this.platforms.length - 1, 30),
    };
    const point = points[room];
    if (!point) throw new Error('Unknown pyramid area');
    const [x, y] = point;
    this.players.forEach((p, id) =>
      Object.assign(p, { x: x + id * 40, y: y - p.h, vx: 0, vy: 0, grounded: true }),
    );
    this.inside = [x > E.insideX, x > E.insideX];
    this.scene = this.inside[0] ? 'interior' : 'exterior';
    this.room = this.scene;
    this.doorTransition = null;
    this.tether.reset();
    this.camera = new PyramidCamera(this.players, {
      width: WORLD.width,
      top: WORLD.top,
      bottom: WORLD.ground + 120,
    });
    this.camera.setScene(this.scene, this.players);
    this.capturePreviousFrame();
  }
  devSkip(room) {
    if (TOMB_POINTS.includes(room)) {
      this.devSkip('lower');
      this.scales.done = true;
      this.scales.gateProgress = 1;
      this.tomb.skip(this, room);
      return;
    }
    this.enterRoom(room);
    if (room !== 'exterior') {
      this.energy.state = 'done';
      this.energy.grant(this);
      this.entrance.progress = 1;
      this.entrance.done = true;
      this.solids = foundationSolids(this.entrance, this.scene, this.platforms);
    }
  }
  get needsHint() {
    return this.tomb.needsHint(this);
  }
  getHintMessage() {
    if (this.tomb.area) {
      this.tomb.hintGiven(this);
      return this.tomb.hint();
    }
    if (!this.powers.granted)
      return 'Benader de Egyptische krachtsteen. Zijn energie wekt jullie eigen kennis en kracht.';
    if (this.entrance.done && this.scene === 'exterior')
      return 'Ga samen voor de opening staan en gebruik de interactieknop om naar binnen te gaan.';
    if (this.scene === 'interior' && this.scales)
      return this.scales.done
        ? 'Anubis laat jullie door. De stenen doorgang is vrij.'
        : 'Benader samen de weegschaal bij Anubis. Ieder bedient een eigen schaal.';
    return this.entrance.done
      ? this.platforms.length
        ? 'Spring via de losse balken omhoog. Iedere verdieping is één speelveld hoog.'
        : 'De binnenruimte is vrij voor de nieuwe levelopbouw. Gebruik de deur om terug te gaan.'
      : this.entrance.glyph.solved
        ? 'Het zegel klopt. De sterke speler kan nu het kettingwiel draaien.'
        : 'De sterke speler pompt de blauwe hendel. De lezer kiest een van de drie tekens en schuift het reliëf in de muur compleet.';
  }
  interactionTargets() {
    if (this.entrance.glyph.visible) return [];
    if (this.tomb.active) return this.tomb.interactionTargets();
    if (this.scene === 'interior' && this.scales && !this.scales.done)
      return [E.innerGate, ANUBIS.interaction];
    if (this.scene === 'interior' && this.scales?.gateProgress === 1)
      return [E.innerGate, TOMB_ENTRY];
    return this.entrance.done
      ? [this.scene === 'interior' ? E.innerGate : E.gate]
      : [GLYPH.interaction, E.lever, ...(this.entrance.glyph.solved ? [E.wheel] : [])];
  }
  startAutoplay() {
    if (!this.autoplay?.active) this.autoplay = new FoundationAutoplay(this);
  }
  stopAutoplay() {
    this.autoplay = null;
    this.entrance.glyph.close();
  }
  // A click or tap on the game canvas, in its own 1200 x 660 pixels.
  pointerDown(x, y) {
    const { pots, area, passage, finale } = this.tomb;
    if (pots.open) {
      pots.close(this);
      return;
    }
    if (!pots.note || pots.note.area !== area || passage || finale) return;
    const r = this.camera.point(pots.note);
    if (Math.hypot(x - r.x - r.w / 2, y - r.y - r.h / 2) < 34) pots.show(this);
  }
  draw(ctx, debug = false, bindings = []) {
    const frame = this.presentationFrame();
    this.presentFrame?.(frame);
    ctx.save();
    frame.camera.apply(ctx);
    // In the ending the whole page shakes instead of the picture inside the window.
    if (this.tomb.shake && !this.pageFinale && !this.motion?.matches) {
      const { x, y } = frame.camera,
        t = this.tomb.finale?.t ?? this.time,
        zoom = 1 + this.tomb.shake * 0.0035;
      // Slightly closer, so the shaking never shows the edge of the picture.
      ctx.translate(x + Math.sin(t * 71) * this.tomb.shake, y + Math.cos(t * 57) * this.tomb.shake);
      ctx.scale(zoom, zoom);
      ctx.translate(-x, -y);
    }
    drawFoundation(ctx, frame);
    drawEntranceHare(ctx, frame);
    this.entrance.failure?.drawWorld(ctx, frame);
    for (const p of frame.players) {
      ctx.save();
      applyStrengthPresentation(ctx, this, p);
      ctx.save();
      ctx.globalAlpha =
        this.tomb.passage || this.tomb.leaving
          ? this.tomb.playerOpacity
          : this.respawns[p.id]?.active
            ? this.respawns[p.id].playerOpacity
            : this.opening?.active
              ? this.opening.playerOpacity
              : 1;
      p.draw(ctx);
      ctx.restore();
      this.respawns[p.id]?.draw(ctx, [p]);
      ctx.restore();
    }
    this.entrance.failure?.drawForeground?.(ctx, frame);
    drawTombFront(ctx, frame);
    if (this.scene === 'exterior') drawEgyptEnergy(ctx, frame);
    drawPyramidAtmosphere(ctx, frame);
    drawControlHints(
      ctx,
      this,
      frame.players.flatMap((p) => {
        const own = bindings[p.id] ?? { label: p.id ? 'Enter' : 'E' };
        if (this.scene === 'exterior' && !this.entrance.done) {
          const hint = entranceHint(this, p.id);
          return hint ? [{ player: p, binding: own, ...hint }] : [];
        }
        return this.interactionTargets(p.id)
          .filter((r) =>
            this.tomb.active
              ? this.tomb.canUse(p, r)
              : r === E.gate || r === E.innerGate
                ? this.atDoor(p)
                : inReach(p, r, r === TOMB_ENTRY ? 5 : 30),
          )
          .map((object) => ({
            player: p,
            binding: this.tomb.binding(object, own),
          }));
      }),
      {
        area: { x: frame.camera.x - 600, y: frame.camera.y - 330, w: 1200 },
        scaleFor: (p) => strengthScale(this, p.id),
      },
    );
    if (debug) {
      ctx.strokeStyle = '#8fe4cc';
      for (const r of this.solids) if (!r.surfaceY) ctx.strokeRect(r.x, r.y, r.w, r.h);
    }
    ctx.restore();
    if (!this.tomb.finale?.all) drawHealth(ctx, this);
    drawTombOverlay(ctx, frame);
    drawAnubisSpeech(ctx, frame);
    this.tether.draw(ctx, frame);
    for (const hint of frame.camera.edgeHints(frame.players)) {
      ctx.save();
      ctx.translate(hint.x, hint.y);
      ctx.fillStyle = hint.id ? '#ffd18c' : '#8de4ef';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('P' + (hint.id + 1), 0, 17);
      ctx.rotate(hint.angle);
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-5, -6);
      ctx.lineTo(-5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    const talkAnchor =
      this.talk && frame.camera.point(characterSpeechAnchor(this, frame.players[this.talk.id]));
    if (
      this.talk &&
      this.talkUntil > this.time &&
      !this.energy.receptionActive &&
      !this.entrance.glyph.visible &&
      !this.tomb.pots.open
    )
      drawSpeechBubble(
        ctx,
        { ...talkAnchor, y: talkAnchor.y - tipLift(this, this.talk.id) },
        this.talk.text,
        Math.min(1, this.talkUntil - this.time),
        {
          width:
            this.scene === 'exterior' && frame.players[this.talk.id].x > GLYPH.frame.x - 140
              ? Math.max(180, frame.camera.point({ x: GLYPH.frame.x - 14, y: 0 }).x)
              : 1200,
          height: 660,
        },
        { pointer: true },
      );
    drawPowerReception(ctx, this, frame);
    for (const [n, t] of Object.entries(this.taskTimes))
      drawTaskBanner(ctx, { title: taskLabel(n), subtitle: 'COMPLETE!' }, this.time - t, 1200);
    if (this.secretAt !== undefined)
      drawTaskBanner(
        ctx,
        { title: 'SECRET TASK', subtitle: 'COMPLETE!' },
        this.time - this.secretAt,
        1200,
      );
    this.opening?.draw(
      ctx,
      frame.players.map((p) => frame.camera.point(p)),
    );
    this.doorTransition?.draw(ctx, !!this.motion?.matches);
    this.panel?.draw(ctx, this);
    this.entrance.failure?.drawOverlay(ctx);
  }
}
