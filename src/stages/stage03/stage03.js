import { EGYPT_POWERS } from './egyptPowers.js';
import { EgyptEnergy, drawEgyptEnergy } from './egyptEnergy.js';
import { Player } from '../../entities/player/createPlayer.js';
import { createSessionState } from '../../core/gameState.js';
import {
  WORLD,
  ENTRANCE as E,
  LEVELS,
  FLOORS,
  foundationSolids,
  resolvePyramidWalls,
} from './foundationLayout.js';
import { PyramidCamera } from './pyramidCamera.js';
import { EntranceMechanism } from './entranceMechanism.js';
import { FoundationAutoplay } from './foundationAutoplay.js';
import { drawFoundation } from './foundationView.js';
import { egyptAssets } from './egyptAssets.js';
import { STAGE3_ROUTES } from './stage03Transitions.js';
import { drawHealth } from '../../ui/components/healthPortrait.js';
import { drawSpeechBubble } from '../../ui/components/speechBubble.js';
import { drawControlHints } from '../../ui/controlHints.js';
import { inReach } from '../stage02/gate/forgottenGate.js';
import { drawTaskBanner, taskLabel } from '../../ui/components/taskBanner.js';
import { PortalOpening } from '../stage01/portalOpening.js';
import { gateSounds } from '../stage02/gate/gateAudio.js';

// Active foundation only. Puzzle, staff, trap, diamond and ending modules remain reusable,
// but are deliberately not instantiated or updated by this stage revision.
export class Stage3 {
  id = 3;
  constructor(
    characters,
    _random,
    session = createSessionState(),
    { routes = STAGE3_ROUTES, assets, powerDefinitions = EGYPT_POWERS } = {},
  ) {
    this.session = session;
    this.routes = routes;
    this.assets = { ...egyptAssets, ...assets };
    this.motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.players = characters.map(
      (c, id) => new Player(id, c, { x: 120 + id * 65, y: WORLD.ground - 56 }, { jumpSpeed: 500 }),
    );
    this.health = characters.map(() => ({ value: 4, max: 4, invulnerable: 0 }));
    this.respawns = [null, null];
    this.inside = [false, false];
    this.interiorOpacity = 0;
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
    this.solids = foundationSolids(this.entrance);
    this.camera = new PyramidCamera(this.players, {
      width: WORLD.width,
      top: WORLD.top,
      bottom: WORLD.ground + 120,
    });
    this.checkpointLevel = 0;
    this.checkpoints = [
      { x: 120, y: WORLD.ground },
      { x: 185, y: WORLD.ground },
    ];
  }
  get crafting() {
    return this.panel;
  }
  get weaponOwner() {
    return null;
  }
  get gemFlight() {
    return this.rewardFlight
      ? { ...this.camera.point(this.rewardFlight), color: 'gold', t: this.rewardFlight.t }
      : null;
  }
  update(dt, inputs) {
    if (this.opening?.active) return;
    this.time += dt;
    inputs = this.autoplay?.active ? this.autoplay.sample(this) : inputs;
    inputs = [0, 1].map((id) => ({ move: 0, ...inputs?.[id] }));
    for (let id = 0; id < 2; id++) {
      this.health[id].invulnerable = Math.max(0, this.health[id].invulnerable - dt);
      this.respawns[id]?.update(dt * 2);
    }
    if (this.talkQueue.length && this.time >= this.talkUntil) this.say(...this.talkQueue.shift());
    this.energy.update(dt, this);
    if (this.energy.locked)
      inputs = inputs.map((a) => ({
        ...a,
        move: 0,
        jump: false,
        interact: false,
        interactHeld: false,
        shoot: false,
      }));
    if (this.powers.granted) this.entrance.update(dt, this, inputs);
    this.solids = foundationSolids(this.entrance);
    for (const p of this.players) {
      if (!this.respawns[p.id]?.active) {
        p.update(inputs[p.id], dt, this.solids, WORLD.width);
        if (p.x > E.insideX) this.inside[p.id] = true;
        if (p.x < E.gate.x - 40 && p.y + p.h > WORLD.ground - 5) this.inside[p.id] = false;
        if (this.inside[p.id]) resolvePyramidWalls(p);
      }
      if (p.y > WORLD.height && this.hurt(p.id)) return;
    }
    this.interiorOpacity = Math.max(
      0,
      Math.min(1, this.interiorOpacity + (this.inside.some(Boolean) ? dt : -dt)),
    );
    this.room = this.inside.some(Boolean) ? 'interior' : 'exterior';
    if (this.inside.every(Boolean)) {
      if (this.checkpoints[0].x < E.insideX)
        this.checkpoints = [
          { x: 900, y: WORLD.ground },
          { x: 945, y: WORLD.ground },
        ];
      for (let i = this.checkpointLevel + 1; i < LEVELS.length; i++)
        if (this.players.every((p) => p.grounded && Math.abs(p.y + p.h - LEVELS[i]) < 3)) {
          const floor = FLOORS.filter((r) => r.y === LEVELS[i] && r.w > 120).sort(
            (a, b) => b.w - a.w,
          )[0];
          this.checkpointLevel = i;
          this.checkpoints = [0, 1].map((id) => ({
            x: floor.x + floor.w / 2 - 30 + id * 60,
            y: floor.y,
          }));
        }
    }
    if (this.rewardFlight) {
      this.rewardFlight.t += dt / 1.5;
      if (this.rewardFlight.t >= 1) this.rewardFlight = null;
    }
    this.camera.update(dt, this.players);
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
  // Retained reward hook; no collectible or secret task calls it in the foundation.
  collectDiamond(point) {
    this.session.gems.gold = true;
    this.secretAt = this.time;
    this.rewardFlight = { ...point, t: 0 };
  }
  hurt(id) {
    const h = this.health[id];
    if (h.invulnerable > 0 || this.respawns[id]?.active) return false;
    h.value--;
    gateSounds.stone(0.2);
    if (h.value <= 0) {
      this.reset();
      return true;
    }
    const p = this.players[id],
      cp = this.checkpoints[id];
    Object.assign(p, { x: cp.x, y: cp.y - p.h, vx: 0, vy: 0, grounded: true });
    this.inside[id] = cp.x > E.insideX;
    h.invulnerable = 2;
    this.respawns[id] = new PortalOpening({ local: true });
    return false;
  }
  reset() {
    const characters = this.players.map((p) => p.character);
    Object.assign(
      this,
      new Stage3(characters, undefined, this.session, {
        routes: this.routes,
        assets: this.assets,
        powerDefinitions: this.powers.definitions,
      }),
    );
    this.opening = new PortalOpening();
  }
  // Explicit developer checkpoints only; normal traversal never calls this method.
  enterRoom(room) {
    const points = {
      exterior: [120, WORLD.ground],
      lower: [920, 2600],
      middle: [1100, 2080],
      upper: [2000, 1560],
      counterweight: [1800, 2340],
      solar: [1100, 2080],
      secret: [920, 2600],
      chamber: [2000, 1560],
    };
    const point = points[room];
    if (!point) throw new Error('Unknown pyramid area');
    const [x, y] = point;
    this.players.forEach((p, id) =>
      Object.assign(p, { x: x + id * 40, y: y - p.h, vx: 0, vy: 0, grounded: true }),
    );
    this.inside = [x > E.insideX, x > E.insideX];
    this.room = this.inside[0] ? 'interior' : 'exterior';
    this.interiorOpacity = this.inside[0] ? 1 : 0;
    this.camera = new PyramidCamera(this.players, {
      width: WORLD.width,
      top: WORLD.top,
      bottom: WORLD.ground + 120,
    });
  }
  devSkip(room) {
    this.enterRoom(room);
    if (room !== 'exterior') {
      this.energy.state = 'done';
      this.energy.grant(this);
      this.entrance.progress = 1;
      this.entrance.done = true;
      this.solids = foundationSolids(this.entrance);
    }
  }
  getHintMessage() {
    if (!this.powers.granted)
      return 'Benader de Egyptische krachtsteen. Zijn energie wekt jullie eigen kennis en kracht.';
    return this.entrance.done
      ? 'Verken de doorlopende piramide via de stenen trappen. De kamers zijn voorlopig leeg.'
      : 'Houd samen de hendel en het kettingwiel vast om het stenen blok omhoog te tillen.';
  }
  interactionTargets(id) {
    return this.entrance.done ? [] : [id === 0 ? E.lever : E.wheel];
  }
  startAutoplay() {
    this.reset();
    this.autoplay = new FoundationAutoplay();
  }
  stopAutoplay() {
    this.autoplay = null;
  }
  draw(ctx, debug = false, bindings = []) {
    ctx.save();
    this.camera.apply(ctx);
    drawFoundation(ctx, this);
    for (const p of this.players) {
      ctx.save();
      ctx.globalAlpha = this.respawns[p.id]?.active
        ? this.respawns[p.id].playerOpacity
        : this.opening?.active
          ? this.opening.playerOpacity
          : 1;
      p.draw(ctx);
      ctx.restore();
      this.respawns[p.id]?.draw(ctx, [p]);
    }
    drawEgyptEnergy(ctx, this);
    drawControlHints(
      ctx,
      this,
      this.players.flatMap((p) =>
        this.interactionTargets(p.id)
          .filter((r) => inReach(p, r))
          .map((object) => ({
            player: p,
            object,
            binding: bindings[p.id] ?? { label: p.id ? 'Enter' : 'E' },
          })),
      ),
    );
    if (debug) {
      ctx.strokeStyle = '#8fe4cc';
      for (const r of this.solids) if (!r.surfaceY) ctx.strokeRect(r.x, r.y, r.w, r.h);
    }
    ctx.restore();
    drawHealth(ctx, this);
    if (this.talk && this.talkUntil > this.time)
      drawSpeechBubble(
        ctx,
        this.camera.point(this.players[this.talk.id]),
        this.talk.text,
        Math.min(1, this.talkUntil - this.time),
        { width: 1200, height: 660 },
        { pointer: true },
      );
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
      this.players.map((p) => this.camera.point(p)),
    );
  }
}
