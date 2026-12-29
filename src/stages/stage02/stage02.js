import { assetUrl } from '../../core/assetUrl.js';
import { Player } from '../../entities/player/createPlayer.js';
import { jumpPlayer, updatePlayerMovement } from '../../entities/player/playerMovement.js';
import { PLAYER_HEIGHT } from '../../entities/player/playerConfig.js';
import { createSessionState } from '../../core/gameState.js';
import { drawHealth } from '../../ui/components/healthPortrait.js';
import { drawSpeechBubble } from '../../ui/components/speechBubble.js';
import { drawTaskBanner, taskLabel } from '../../ui/components/taskBanner.js';
import { drawControlHints, tipLift } from '../../ui/controlHints.js';
import { getCharacterImage } from '../../entities/player/characterAssets.js';
import { drawJungle } from './jungleView.js';
import {
  CROSSING,
  GATE,
  LAND,
  PARKOUR_VINE,
  QUICKSAND,
  WIND_TEMPLE,
  WORLD,
} from './stage02Layout.js';
import { WindTemple } from './windTemple/windTemple.js';
import {
  drawEntryRope,
  drawWindTemple,
  drawWindTempleBanners,
} from './windTemple/windTempleView.js';
import { drawUnclog } from './windTemple/unclogView.js';
import { drawJungleTerrain, drawQuicksand } from './stage02View.js';
import { HINT_REACH, Vine } from './objects/vine.js';
import { MATERIALS } from '../../shared/crafting/craftingConfig.js';
import { Plank } from './objects/plank.js';
import { PlankCrafting } from './crafting/plankCrafting.js';
import { drawCrafting } from './crafting/craftingView.js';
import { playWoodImpact } from './crafting/craftingAudio.js';
import { PortalOpening } from '../../shared/portal/portalOpening.js';
import {
  AGILITY,
  AncientEnergy,
  createPowers,
  STRENGTH,
} from '../../shared/powers/ancientEnergy.js';
import {
  ForgottenGate,
  RESIZE_TIME,
  SHRINK_SCALE,
  setPlayerScale,
} from '../../shared/gate/forgottenGate.js';
import { overlaps } from '../../core/physics/collision.js';
import { gateSounds } from '../../shared/gate/gateAudio.js';
import { DiamondMaze } from './maze/diamondMaze.js';
import { drawChasmMonster, SPIT, spitPose } from './chasm/chasmMonster.js';
import {
  drawCarriedItems,
  drawGameOver,
  drawMaze,
  drawMazeHud,
  drawMazeRewards,
} from './maze/mazeView.js';
import {
  drawEnergyFlow,
  drawGateEffects,
  drawSecretBanner,
  drawTaskComplete,
  drawGateScene,
  drawIntroRunes,
  drawScaledPlayer,
} from '../../shared/gate/gateView.js';
import { Stage2Autoplay } from './stage02Autoplay.js';

const { width: WIDTH, height: HEIGHT, trailY: GROUND } = WORLD;
const STANDARD_ABILITIES = { jumpSpeed: 500 };
const FALL_Y = HEIGHT + 24;
const RESPAWN_ANIMATION_SPEED = 2;
const GRAB_BUFFER = 0.15;
const REGRAB_DELAY = 0.15;
const SLIP_TIME = 0.56;
const QUICKSAND_MIDPOINT = QUICKSAND.x + QUICKSAND.w / 2;
const FAILED_FALL_RATE = 0.84;
const FAILED_FALL_MAX_DRIFT = 38;
const SLIP_MESSAGE_TIME = 3;
const SINK_SPEED = 58;
const SLIP_MESSAGE = 'Ohh... ik moet blijkbaar op een andere manier oversteken!';
// Falling into the chasm where the ancient bridge is missing leads to the Forgotten Gate.
const CHASM_DROP = 130;
const RESCUE_DELAY = 1.6;
const MAZE_END_DELAY = 0.7;
const GAME_OVER_TIME = 2.4;
const GIVE_UP_TIME = 3;
const GEM_FLIGHT_TIME = 1.2;
// Both players are in the Stage 3 portal: a short moment for the banner, then the transition.
const STAGE_END_DELAY = 1.8;
const inChasm = (player) => {
  const center = player.x + player.w / 2;
  return center > CROSSING.left && center < CROSSING.right;
};
const crossingSolids = (plank) => [...Object.values(LAND), ...plank.solids, ...WindTemple.solids()];
const atChasmEdge = (player) =>
  onExitBank(player) && player.x + player.w / 2 > CROSSING.mechanism.x - 10;
const onExitBank = (player) =>
  player.grounded &&
  player.x + player.w / 2 > LAND.nearBank.x &&
  Math.abs(player.y + player.h - LAND.nearBank.y) <= 1;
const LINE_MIN_TIME = 1.6;
const LINE_TIME_PER_CHAR = 0.045;
const DEMO_HOLD = 1.1;
const ease = (t) => t * t * (3 - 2 * t);
const lockedInput = (input) => ({
  ...input,
  move: 0,
  jump: false,
  crouch: false,
  interact: false,
  interactHeld: false,
});
export const STAGE2_BACKGROUND = assetUrl('/assets/images/stage2/stage2-background.png');

function drawBackground(ctx) {
  const image = getCharacterImage(STAGE2_BACKGROUND);
  if (!image) {
    drawJungle(ctx, WIDTH, HEIGHT, 0);
    return;
  }
  // Align the walkable trail in the source image with the floor while covering the entire canvas.
  const trailY = image.naturalHeight * 0.81;
  const scale = Math.max(
    WIDTH / image.naturalWidth,
    GROUND / trailY,
    (HEIGHT - GROUND) / (image.naturalHeight - trailY),
  );
  const width = image.naturalWidth * scale;
  ctx.drawImage(
    image,
    (WIDTH - width) / 2,
    GROUND - trailY * scale,
    width,
    image.naturalHeight * scale,
  );
}

function spawnPlayer(id, character, section = 'crossing') {
  const player = new Player(
    id,
    character,
    section === 'gate'
      ? { x: GATE.spawn[id], y: GATE.ground.y - PLAYER_HEIGHT }
      : section === 'maze'
        ? { x: DiamondMaze.spawn(id).x, y: DiamondMaze.spawn(id).y - PLAYER_HEIGHT }
        : section === 'bridge'
          ? { x: LAND.nearBank.x + 24 + id * 48, y: LAND.nearBank.y - PLAYER_HEIGHT }
          : { x: 156 + id * 70, y: LAND.entrance.y - PLAYER_HEIGHT },
    { ...STANDARD_ABILITIES },
  );
  player.grounded = true;
  return player;
}

function touchesQuicksand(player) {
  return (
    !player.grounded &&
    player.y + player.h >= QUICKSAND.y &&
    player.x + player.w > QUICKSAND.x &&
    player.x < QUICKSAND.x + QUICKSAND.w
  );
}

function willTouchQuicksand(player, input, dt, solids) {
  // Use the same movement and solid collisions as the live drop, with the current steering.
  const projected = { ...player };
  while (!projected.grounded && projected.y + projected.h < QUICKSAND.y) {
    updatePlayerMovement(projected, input, dt, solids, WIDTH);
  }
  return touchesQuicksand(projected);
}

export class Stage2 {
  id = 2;

  constructor(characters, _random, session = createSessionState()) {
    this.session = session;
    this.complete = false;
    this.time = 0;
    this.motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.vine = new Vine(PARKOUR_VINE);
    this.plank = new Plank();
    this.solids = crossingSolids(this.plank);
    this.crafting = new PlankCrafting(playWoodImpact);
    this.vineHints = new WeakSet();
    this.players = characters.map((character, index) => spawnPlayer(index, character));
    this.respawns = this.players.map(() => null);
    this.sinking = this.players.map(() => null);
    this.vineInput = this.players.map(() => ({
      grabUntil: 0,
      regrabAt: 0,
      slipAt: 0,
      failedSwing: false,
      manualDrop: null,
    }));
    this.slipMessage = null;
    this.health = this.players.map(() => ({ value: 4, max: 4, invulnerable: 0 }));
    // Stage 2 powers (slot based), the intro event and the secret task all reset with a new attempt.
    this.section = 'crossing';
    this.powers = createPowers();
    this.energy = new AncientEnergy();
    this.gate = null;
    this.maze = null;
    // Task 02 (mandatory): the wind temple up to the Stage 3 portal.
    this.temple = new WindTemple();
    this.chasm = {
      fallen: this.players.map(() => false),
      rescueAt: null,
      spit: this.players.map(() => null),
    };
    // Optional secret task towards the green diamond (shortcut route).
    this.progress = { secretPart1: false, secretPart2: false };
    this.sounds = gateSounds;
    this.talk = null;
    this.talkQueue = [];
    this.saidAt = new Map();
    this.said = new Set();
    this.demo = null;
    this.demoEffects = [];
    this.autoplay = null;
  }

  // Intro demonstration: Player 1 briefly shrinks and grows back, Player 2 flexes.
  startIntroAction(action) {
    const player = this.players[action === 'shrink' ? AGILITY : STRENGTH];
    if (!player || this.respawns[player.id] || this.sinking[player.id]) return;
    const color = action === 'shrink' ? '#5fdcff' : '#ffb347';
    this.demoEffects.push({
      kind: action === 'shrink' ? 'shrink' : 'grow',
      x: player.x + player.w / 2,
      y: player.y + player.h,
      at: this.time,
      color,
    });
    this.sounds.magic?.();
    if (action === 'shrink' && player.grounded && !player.hanging) this.demo = { t: 0 };
  }

  updateDemo(dt) {
    this.demoEffects = this.demoEffects.filter((effect) => this.time - effect.at < 1.2);
    const player = this.players[AGILITY];
    if (!this.demo) return;
    if (!player || this.respawns[AGILITY] || this.sinking[AGILITY] || player.hanging) {
      this.demo = null;
      if (player) delete player.sizeScale;
      return;
    }
    const { t } = this.demo;
    const shrinkEnd = RESIZE_TIME,
      growStart = shrinkEnd + DEMO_HOLD;
    const next = t + dt;
    const scale =
      next < shrinkEnd
        ? 1 - (1 - SHRINK_SCALE) * ease(next / shrinkEnd)
        : next < growStart
          ? SHRINK_SCALE
          : SHRINK_SCALE + (1 - SHRINK_SCALE) * ease(Math.min(1, (next - growStart) / RESIZE_TIME));
    const rect = { ...player };
    setPlayerScale(rect, scale);
    // Only grow back where the full hitbox is free.
    if (scale > (player.sizeScale ?? 1) && this.solids.some((solid) => overlaps(rect, solid)))
      return;
    if (t < growStart && next >= growStart)
      this.demoEffects.push({
        kind: 'grow',
        x: player.x + player.w / 2,
        y: player.y + player.h,
        at: this.time,
        color: '#5fdcff',
      });
    this.demo.t = next;
    setPlayerScale(player, scale);
    if (next >= growStart + RESIZE_TIME) {
      delete player.sizeScale;
      this.demo = null;
    }
  }

  // One speech bubble at a time through the existing bubble renderer, so lines never overlap.
  say(index, text, { cooldown = 0, action } = {}) {
    if (this.talk?.text === text || this.talkQueue.some((line) => line.text === text)) return;
    if (cooldown && this.time - (this.saidAt.get(text) ?? -Infinity) < cooldown) return;
    this.saidAt.set(text, this.time);
    this.talkQueue.push({ index, text, action });
  }

  sayOnce(key, lines) {
    if (this.said.has(key)) return;
    this.said.add(key);
    lines.forEach(([index, text]) => this.say(index, text));
  }

  updateTalk() {
    if (this.talk && this.time < this.talk.until) return;
    const next = this.talkQueue.shift();
    if (next?.action) this.startIntroAction(next.action);
    this.talk = next
      ? {
          ...next,
          from: this.time,
          until: this.time + LINE_MIN_TIME + next.text.length * LINE_TIME_PER_CHAR,
        }
      : null;
  }

  enterGate() {
    this.section = 'gate';
    this.powers.granted = true;
    const first = !this.gate;
    // The gate stays solved for the whole stage attempt; its portal can be re-entered.
    this.gate ??= new ForgottenGate();
    this.gate.entered.clear();
    this.maze = null;
    this.players = this.players.map(({ id, character }) => spawnPlayer(id, character, 'gate'));
    this.respawns = this.players.map(() => null);
    this.sinking = this.players.map(() => null);
    this.slipMessage = null;
    this.talk = null;
    this.talkQueue = [];
    this.opening = new PortalOpening();
    if (first) this.say(AGILITY, 'Die oude poort zit potdicht...');
    else if (this.gate.door.state === 'open')
      this.say(STRENGTH, 'Het portaal is er nog. Nog een poging?');
  }

  finishCrossing() {
    this.powers.granted = true;
    this.energy.state = 'done';
    Object.assign(this.plank, { state: 'consumed', carrier: null, auto: null, speech: null });
    Object.assign(this.plank, { safeCheckpoint: true, thanked: true });
    this.players.forEach(({ id }) => this.plank.crossed.add(id));
    this.solids = crossingSolids(this.plank);
  }

  solveGate() {
    this.gate ??= new ForgottenGate();
    this.gate.block.progress = 1;
    Object.assign(this.gate.door, { state: 'open', progress: 1 });
    this.gate.openedAt = this.time - 10;
    this.gate.completed = true;
    this.progress.secretPart1 = true;
  }

  // In the gate or maze, and after the crossing as long as the diamond is missing: skipping
  // onwards must never pass the secret task without its reward.
  get inSecretTask() {
    if (this.section !== 'crossing') return true;
    return this.plank.safeCheckpoint && !this.progress.secretPart2 && !this.session.gems.green;
  }

  // Pause menu: the task that skipTask() completes, or null when there is nothing to skip.
  get currentTask() {
    if (this.complete || this.temple.doneAt !== null) return null;
    if (this.inSecretTask) return 'de secret task, met diamant';
    if (!this.plank.safeCheckpoint) return 'over het drijfzand';
    return this.temple.unclogged ? 'omhoog naar het portaal' : 'de luchtbuis schoonmaken';
  }

  skipTask() {
    if (!this.currentTask) return;
    this.stopAutoplay();
    // The gate and the maze behind it are one secret task.
    if (this.inSecretTask) {
      this.clearMovement();
      this.solveGate();
      this.returnToBridge('won');
      this.session.gems.green = true;
      return;
    }
    const crossed = this.plank.safeCheckpoint;
    this.clearMovement();
    this.returnToBridge('left');
    if (!crossed) {
      this.crafting = new PlankCrafting(playWoodImpact);
      this.finishCrossing();
      this.task1At = this.time;
    } else if (!this.temple.unclogged) {
      this.temple.entry = null;
      Object.assign(this.temple.unclog, { visible: false, done: true });
      this.temple.breakThrough(this);
    } else {
      // Both step into the Stage 3 portal, exactly as after climbing up.
      this.opening = null;
      const { portal } = WIND_TEMPLE;
      for (const player of this.players) {
        Object.assign(player, { x: portal.x + 11, y: portal.y + portal.h - player.h });
        this.temple.entered.add(player.id);
      }
      this.temple.portalOpenAt ??= this.time;
      this.temple.doneAt = this.time;
    }
  }

  // Nobody keeps hanging, sinking or slipping when a skip moves the players.
  clearMovement() {
    this.vine = new Vine(PARKOUR_VINE);
    this.demo = null;
    this.slipMessage = null;
    this.vineInput = this.players.map(() => ({
      grabUntil: 0,
      regrabAt: 0,
      slipAt: 0,
      failedSwing: false,
      manualDrop: null,
    }));
  }

  // Pause menu, with the code: counts as played to the end, green diamond included.
  skipStage() {
    this.stopAutoplay();
    this.session.gems.green = true;
  }

  // What a refresh keeps: finished tasks and the part of the stage where the players are.
  saveProgress() {
    return {
      section: this.section,
      powers: this.powers.granted,
      crossed: this.plank.safeCheckpoint,
      gate: this.progress.secretPart1,
      diamond: this.session.gems.green || this.progress.secretPart2,
      unclogged: this.temple.unclogged,
    };
  }

  restoreProgress({ section, powers, crossed, gate, diamond, unclogged }) {
    if (powers) {
      this.powers.granted = true;
      this.energy.state = 'done';
    }
    if (crossed) {
      this.finishCrossing();
      this.task1At = -Infinity;
    }
    if (gate) this.solveGate();
    if (diamond) {
      this.progress.secretPart2 = true;
      this.session.gems.green = true;
    }
    if (unclogged) {
      this.temple.unclogged = true;
      this.temple.unclog.done = true;
    }
    if (section === 'maze') this.enterMaze();
    else if (section === 'gate') this.enterGate();
    else if (crossed || gate) this.returnToBridge('left');
  }

  // Dev-only test shortcuts, called by npm run stage2:<point>. Never used in normal play.
  devSkip(at) {
    // Task 01 (crossing planks over the quicksand) counts as done for every skip point.
    this.finishCrossing();
    this.task1At = -Infinity;
    if (at === 'windtempel' || at === 'lier') {
      this.returnToBridge('left');
      // Lier skip: the pipe is already clean and Agility waits on the temple ledge.
      if (at === 'lier') {
        this.temple.unclogged = true;
        this.temple.unclog.done = true;
        const agile = this.players[AGILITY];
        Object.assign(agile, { x: WIND_TEMPLE.ledge.x + 20, y: WIND_TEMPLE.ledge.y - agile.h });
      }
      this.talk = null;
      this.talkQueue = [];
      return;
    }
    if (at === 'bridge' || at === 'diamond') {
      if (at === 'diamond') this.solveGate();
      this.returnToBridge(at === 'diamond' ? 'won' : 'left');
      if (this.gemFlight) this.updateGemFlight(GEM_FLIGHT_TIME);
      this.secretBannerAt = undefined;
      this.talk = null;
      this.talkQueue = [];
      return;
    }
    if (at !== 'gate') this.solveGate();
    this.enterGate();
    if (at === 'maze') this.enterMaze();
    // Portal skip: both players already wait right in front of the open portal.
    if (at === 'portal')
      this.players.forEach((p, id) =>
        Object.assign(p, { x: 712 + id * 50, y: GATE.foundation.y - p.h }),
      );
    this.talk = null;
    this.talkQueue = [];
  }

  enterMaze() {
    this.section = 'maze';
    this.maze = new DiamondMaze();
    this.mazeEndAt = null;
    this.players = this.players.map(({ id, character }) => spawnPlayer(id, character, 'maze'));
    this.respawns = this.players.map(() => null);
    this.talk = null;
    this.talkQueue = [];
    this.opening = new PortalOpening();
  }

  // Back at the ancient bridge: with the diamond when the maze was solved, without after a death.
  returnToBridge(result) {
    const won = result === 'won';
    const carrier = this.maze?.diamond.carrier ?? AGILITY;
    // A beetle death in the maze refills health: the penalty is losing the diamond run.
    if (!won)
      for (const health of this.health)
        Object.assign(health, { value: health.max, invulnerable: 0 });
    this.section = 'crossing';
    this.maze = null;
    this.players = this.players.map(({ id, character }) => spawnPlayer(id, character, 'bridge'));
    this.respawns = this.players.map(() => null);
    this.sinking = this.players.map(() => null);
    this.temple.resetSize();
    this.temple.dropRope(this);
    this.temple.entered.clear();
    this.chasm = {
      fallen: this.players.map(() => false),
      rescueAt: null,
      spit: this.players.map(() => null),
    };
    this.talk = null;
    this.talkQueue = [];
    this.opening = new PortalOpening();
    if (won) {
      // The diamond flies from its carrier into the green slot of the panel.
      this.progress.secretPart2 = true;
      this.secretBannerAt = this.time;
      const p = this.players[carrier];
      this.gemFlight = { color: 'green', x: p.x + p.w / 2, y: p.y - 14, t: 0 };
    } else if (result !== 'left') this.say(STRENGTH, 'Au... dat ging mis.');
  }

  updateGemFlight(dt) {
    if (!this.gemFlight) return;
    this.gemFlight.t += dt / GEM_FLIGHT_TIME;
    if (this.gemFlight.t < 1) return;
    this.session.gems.green = true;
    this.gemFlight = null;
  }

  updateMaze(dt, inputs) {
    const maze = this.maze;
    this.updateTalk();
    for (const health of this.health) health.invulnerable = Math.max(0, health.invulnerable - dt);
    if (maze.result) {
      this.mazeEndAt ??= this.time + (maze.result === 'trapped' ? GAME_OVER_TIME : MAZE_END_DELAY);
      if (maze.result === 'dead') this.say(maze.crushed, 'Aaahh!');
      if (this.time >= this.mazeEndAt) this.returnToBridge(maze.result);
      return;
    }
    // Safety net: everyone still inside holds interact for a few seconds to climb back out.
    const inside = this.players.filter((player) => !maze.exited.has(player.id));
    maze.giveUp = inside.every((player) => inputs[player.id]?.interactHeld) ? maze.giveUp + dt : 0;
    if (maze.giveUp >= GIVE_UP_TIME) {
      maze.result = 'left';
      return;
    }
    maze.beforeMove(dt, this, inputs);
    const solids = maze.solids;
    this.solids = solids;
    for (const [index, player] of this.players.entries()) {
      if (maze.exited.has(index)) continue;
      const input = maze.frozen(index)
        ? lockedInput(inputs[index])
        : { ...inputs[index], interact: false };
      player.update(input, dt, solids, WIDTH);
    }
    maze.afterMove(dt, this);
  }

  // The partner of a player who fell walks and jumps after them.
  rescueInputs(inputs) {
    const { fallen, rescueAt } = this.chasm;
    if (rescueAt === null || this.time < rescueAt) return inputs;
    this.temple.dropRope(this);
    return inputs.map((input, id) => {
      const player = this.players[id];
      if (fallen[id] || player.x + player.w / 2 < LAND.lower.x || this.crafting.busy) return input;
      return {
        ...lockedInput(input),
        move: 1,
        jump: player.grounded && !inChasm(player),
      };
    });
  }

  updateChasm() {
    const { fallen } = this.chasm;
    this.players.forEach((player, id) => {
      if (fallen[id] || this.respawns[id] || this.sinking[id] || !inChasm(player)) return;
      if (player.y + player.h > LAND.nearBank.y + 8) this.say(id, 'Aaahh!', { cooldown: 2 });
      if (player.y + player.h > LAND.nearBank.y + CHASM_DROP) {
        fallen[id] = true;
        player.vx = player.vy = 0;
        // Secret task already done: the creature in the depths spits the player back out.
        if (this.progress.secretPart2 || this.session.gems.green) {
          this.chasm.spit[id] = this.chasm.monsterAt = this.time;
          return;
        }
        const partner = this.players.find((other, i) => i !== id && !fallen[i]);
        // A partner up in the wind temple (or on the rope) cannot jump after them: the
        // chasm pulls them along, so a fall always leads to the secret task.
        if (partner && (partner.y + partner.h < LAND.nearBank.y - 100 || partner.hanging)) {
          this.temple.dropRope(this);
          this.say(partner.id, 'Ik kom je helpen!');
          this.temple.effect('shrink', partner, this.time, '#9ef7ec');
          this.sounds.magic?.();
          fallen[partner.id] = true;
          return;
        }
        if (partner) {
          this.say(partner.id, 'Ik kom je helpen!');
          this.chasm.rescueAt = this.time + RESCUE_DELAY;
        }
      }
    });
    this.chasm.spit.forEach((start, id) => {
      if (start === null) return;
      const t = this.time - start;
      const player = this.players[id];
      if (t < SPIT.launch) return;
      if (fallen[id]) {
        fallen[id] = false;
        this.sounds.stone?.(0.3);
      }
      const pose = spitPose(t, player);
      Object.assign(player, { x: pose.x, y: pose.y, vx: 0, vy: 0, grounded: pose.done });
      if (pose.done) {
        this.chasm.spit[id] = null;
        this.say(id, 'We hebben de secret task al gehaald!', { cooldown: 4 });
      }
    });
    if (this.chasm.spit.some((start) => start !== null)) return;
    if (fallen.every(Boolean)) this.enterGate();
  }

  updateGate(dt, inputs) {
    const gate = this.gate;
    gate.update(dt, this, inputs);
    const solids = gate.solids;
    this.solids = solids;
    for (const [index, player] of this.players.entries()) {
      const respawn = this.respawns[index];
      if (respawn) {
        respawn.update(dt * RESPAWN_ANIMATION_SPEED);
        if (!respawn.active) this.respawns[index] = null;
        continue;
      }
      const input = gate.frozen(index)
        ? lockedInput(inputs[index])
        : { ...inputs[index], interact: false };
      if (gate.frozen(index) && index === STRENGTH) input.interactHeld = true;
      player.update(input, dt, solids, WIDTH);
      if (player.y >= FALL_Y && this.respawn(player)) return;
    }
    this.updateTalk();
    if (gate.entered.size === this.players.length) this.enterMaze();
  }

  tryGrab(player, offset) {
    if (
      this.plank.carrier === player.id ||
      this.sinking[player.id] ||
      !this.vine.grab(player, this.solids, offset)
    )
      return false;
    const request = this.vineInput[player.id];
    request.grabUntil = 0;
    request.manualDrop = null;
    return true;
  }

  respawn(player) {
    const { id, character } = player;
    if (this.crafting.owner === id) this.crafting.close();
    if (this.plank.carrier === id) this.plank.recover();
    this.plank.crossed.delete(id);
    this.plank.approached.delete(id);
    const health = this.health[id];
    health.value = Math.max(0, health.value - 1);
    if (health.value === 0) {
      this.reset();
      return true;
    }
    const request = this.vineInput[id];
    const failedSwing = Boolean(request.failedSwing && this.sinking[id]);
    Object.assign(request, { grabUntil: 0, regrabAt: 0, slipAt: 0, failedSwing, manualDrop: null });
    this.sinking[id] = null;
    if (this.section === 'gate' && id === AGILITY) this.gate.resetSize();
    if (this.section === 'crossing' && id === AGILITY) this.temple.resetSize();
    if (this.temple.rope.occupant === id) this.temple.dropRope(this);
    this.players[id] = spawnPlayer(id, character, this.section);
    if (
      this.section === 'crossing' &&
      (this.plank.safeCheckpoint || (this.plank.auto && this.plank.helper === id))
    ) {
      Object.assign(this.players[id], {
        x: LAND.lower.x + 36,
        y: LAND.lower.y - this.players[id].h,
        grounded: true,
      });
    }
    this.respawns[id] = new PortalOpening({ local: true });
    return false;
  }

  reset() {
    const characters = this.players.map((player) => player.character);
    Object.assign(this, new Stage2(characters, undefined, this.session));
    this.opening = new PortalOpening();
  }

  // Pause menu demo: restarts the stage and plays both players through normal inputs.
  startAutoplay() {
    this.reset();
    this.autoplay = new Stage2Autoplay(this);
  }

  stopAutoplay() {
    this.autoplay = null;
  }

  update(dt, inputs) {
    if (this.opening?.active || this.complete) return;
    if (this.autoplay?.active) inputs = this.autoplay.sample();
    this.time += dt;
    this.updateGemFlight(dt);
    if (this.section === 'gate') {
      this.updateGate(dt, inputs);
      return;
    }
    if (this.section === 'maze') {
      this.updateMaze(dt, inputs);
      return;
    }
    inputs = this.rescueInputs(inputs);
    this.energy.update(dt, this, () => {
      this.powers.granted = true;
      this.sounds.magic?.();
    });
    this.updateTalk();
    this.updateDemo(dt);
    const craftingOwner = this.crafting.busy ? this.crafting.owner : null;
    if (craftingOwner !== null) this.crafting.handleControls(dt, inputs[craftingOwner]?.crafting);
    this.crafting.update(dt, this);
    this.plank.update(dt, this);
    // Task 01 is done once both are safely across and the crossing planks give way.
    if (this.plank.safeCheckpoint && this.task1At === undefined) this.task1At = this.time;
    this.solids = crossingSolids(this.plank);
    const used = this.powers.granted ? this.temple.update(dt, this, inputs) : new Set();
    if (this.temple.doneAt !== null && this.time - this.temple.doneAt >= STAGE_END_DELAY) {
      this.complete = true;
      return;
    }
    inputs = inputs.map((input, id) =>
      this.temple.frozen(id)
        ? lockedInput(input)
        : used.has(id)
          ? { ...input, interact: false }
          : input,
    );
    const pendingGrabs = [];
    for (const [index, player] of this.players.entries()) {
      if (this.chasm.fallen[index] || this.chasm.spit[index] !== null) continue;
      if (
        this.temple.rope.occupant === index ||
        this.temple.entered.has(index) ||
        this.temple.holds(index)
      )
        continue;
      const request = this.vineInput[index];
      const respawn = this.respawns[index];
      if (respawn) {
        respawn.update(dt * RESPAWN_ANIMATION_SPEED);
        if (!respawn.active) {
          this.respawns[index] = null;
          if (request.failedSwing)
            this.slipMessage ??= { index, until: this.time + SLIP_MESSAGE_TIME };
          request.failedSwing = false;
        }
        continue;
      }
      if (this.sinking[index]) {
        player.y += SINK_SPEED * dt;
        if (player.y >= QUICKSAND.y + 16 && this.respawn(player)) return;
        continue;
      }
      const autoControls = this.plank.controls(player, dt);
      if (autoControls) {
        request.grabUntil = 0;
        player.update(autoControls, dt, this.solids, WIDTH);
        continue;
      }
      if (craftingOwner === index || (this.crafting.busy && this.crafting.owner === index)) {
        player.vx = player.vy = 0;
        request.grabUntil = 0;
        continue;
      }
      const { move, jump, crouch } = inputs[index];
      let { interact } = inputs[index];
      if (interact && this.plank.canDiscover(player) && this.crafting.open(player)) {
        player.facing = 1;
        player.vx = player.vy = 0;
        request.grabUntil = 0;
        continue;
      }
      if (interact && this.plank.interact(player, this.players)) {
        interact = false;
        request.grabUntil = 0;
        this.solids = crossingSolids(this.plank);
      }
      const { hanging } = player;
      let jumping = jump;
      if (hanging) {
        if (
          hanging.active &&
          hanging === this.vine &&
          index !== PARKOUR_VINE.swingPlayerId &&
          (!jump || interact || request.slipAt)
        ) {
          if (!interact) {
            if (!request.slipAt) {
              if (player.x + player.w / 2 > QUICKSAND_MIDPOINT && hanging.angularVelocity > 0)
                request.slipAt = this.time + SLIP_TIME;
              continue;
            }
            if (this.time < request.slipAt) continue;
          }
          request.slipAt = 0;
          jumping = false;
          if (interact) request.manualDrop = { quicksandAhead: false };
          else request.failedSwing = true;
          const drift = Math.cos(hanging.angle) * hanging.length * hanging.angularVelocity * 0.5;
          player.swingMomentum = Math.max(
            -FAILED_FALL_MAX_DRIFT,
            Math.min(FAILED_FALL_MAX_DRIFT, drift),
          );
        } else if (hanging.active && !jump && !interact) continue;
        request.grabUntil = 0;
        request.regrabAt = this.time + REGRAB_DELAY;
        const verticalMomentum = hanging.release(player, jumping);
        if (jumping) jumpPlayer(player, verticalMomentum);
      } else {
        if (interact && !request.failedSwing && this.time >= request.regrabAt)
          request.grabUntil = this.time + GRAB_BUFFER;
        if (request.grabUntil > this.time) {
          if (this.tryGrab(player)) continue;
          pendingGrabs.push({ player, offset: this.vine.gripOffset(player) });
        }
      }
      const movement = request.failedSwing
        ? { move: 0, jump: false, crouch: false }
        : { move, jump: jumping, crouch: hanging && jumping ? false : crouch };
      if (!hanging) this.temple.applyWind(player, dt, this);
      player.update(movement, request.failedSwing ? dt * FAILED_FALL_RATE : dt, this.solids, WIDTH);
      if (player.grounded) {
        request.failedSwing = false;
        request.manualDrop = null;
      }
      if (touchesQuicksand(player)) {
        request.failedSwing ||= Boolean(request.manualDrop);
        request.manualDrop = null;
        player.y = QUICKSAND.y - player.h;
        player.vx = player.vy = player.swingMomentum = 0;
        request.grabUntil = 0;
        this.sinking[index] = { at: this.time, x: player.x + player.w / 2 };
      } else if (player.y >= FALL_Y) {
        if (this.respawn(player)) return;
      } else if (request.manualDrop) {
        request.manualDrop.quicksandAhead = willTouchQuicksand(
          player,
          { ...movement, jump: false },
          dt,
          this.solids,
        );
      }
    }
    const rider = this.vine.occupant?.id;
    const losingGrip = this.vineInput[rider]?.slipAt;
    // Slow this pass just enough for the grip animation to finish over the sand.
    this.vine.update(
      losingGrip ? dt * 0.5 : dt,
      inputs[rider]?.move ?? 0,
      this.solids,
      !this.motion?.matches,
    );
    for (const { player, offset } of pendingGrabs) {
      const request = this.vineInput[player.id];
      if (request.grabUntil > this.time) this.tryGrab(player, offset);
    }
    // Follow the final player positions and detect arrival in this same simulation step.
    this.plank.update(0, this);
    this.updateChasm();
  }

  getVineHints(bindings) {
    if (this.opening?.active) return [];
    return this.players.flatMap((player) => {
      const binding = bindings[player.id];
      const reach = HINT_REACH + (this.vineHints.has(player) ? 10 : 0);
      if (
        !binding ||
        this.plank.carrier === player.id ||
        (this.crafting.busy && this.crafting.owner === player.id) ||
        this.respawns[player.id] ||
        this.sinking[player.id] ||
        this.vineInput[player.id].failedSwing ||
        !this.vine.active ||
        this.vine.occupant ||
        this.vine.distanceToGrip(player) > reach
      ) {
        this.vineHints.delete(player);
        return [];
      }
      this.vineHints.add(player);
      const { x, y, length } = this.vine;
      return [{ player, binding, at: { x, y: y + length - 14 } }];
    });
  }

  getHintMessage() {
    if (this.section === 'gate') return this.getGateHint();
    if (this.section === 'maze')
      return 'Verzamel alle muntjes: dan verschijnt de sleutel voor het slot in de vloer. Loop tegen aarde of zand om te graven, bukken graaft omlaag. Zand stroomt weg als je de aarde eronder weghaalt en kan zo een gat vullen. Rotsblokken vallen als er niets meer onder ligt; alleen Spirit of Strength kan ze duwen. Spirit of Agility krimpt bij het blauwe symbool en kruipt door lage gangen. Spring op kevers om ze uit te schakelen. Vast? Houd allebei 3 seconden de interactieknop ingedrukt om terug te gaan naar de brug.';
    if (this.players.some((player) => atChasmEdge(player)))
      return 'De oude brug is ingestort. Waar zou die diepte naartoe leiden?';
    if (this.plank.safeCheckpoint && this.temple.doneAt === null) return this.getTempleHint();
    if (this.players.some((player) => this.plank.canDiscover(player)))
      return 'Twee losse planken liggen tegen de stenen verhoging.';
    if (this.plank.auto) return 'De oversteekplanken worden neergelegd.';
    if (this.plank.state === 'placed')
      return 'De oversteekplanken liggen klaar. Je partner kan oversteken.';
    if (
      this.vine.occupant ||
      this.players.some((player) => this.vine.distanceToGrip(player) <= HINT_REACH)
    ) {
      return 'Spring vanaf de boomstam en pak de liaan vast. Stuur mee met de zwaai. Spring op het juiste moment los om het drijfzand over te steken.';
    }
    return 'Jungleverbinding actief. Jullie kunnen samen op verkenning.';
  }

  getTempleHint() {
    const { temple } = this;
    const agile = this.players[AGILITY];
    const feetOn = (surface) =>
      agile.grounded &&
      Math.abs(agile.y + agile.h - surface.y) <= 1 &&
      agile.x + agile.w / 2 >= surface.x &&
      agile.x + agile.w / 2 <= surface.x + surface.w;
    if (temple.unclog.visible)
      return 'Spirit of Strength laat het touw zakken of trekt het op (omhoog/omlaag) en houdt het stil bij een prop. Spirit of Agility mikt (muis of stick), klikt een gereedschap aan of wisselt met Q of B, en houdt de interactieknop of muisknop vast: spray lost slijm op en weekt korsten in, de borstel veegt bladeren weg en schrobt ingeweekte korsten.';
    if (!temple.unclogged && temple.size.phase === 'small')
      return 'Nu ben je klein genoeg. Ga boven de buisopening naast de blauwe steen staan en buk (omlaag) om erin te kruipen.';
    if (!temple.unclogged)
      return 'Zie je de propjes vuil in de buis? Op ware grootte past Spirit of Agility er niet in. Krimp eerst bij de blauwe steen, dan kun je in de buis kruipen.';
    if (temple.portalOpenAt !== null)
      return 'Het portaal naar Stage 03 is open. Stap er allebei in met je interactieknop.';
    if (temple.rope.occupant !== null)
      return 'Spirit of Agility houdt de interactieknop bij de lier ingedrukt om het touw op te draaien.';
    if (feetOn(WIND_TEMPLE.ledge) || feetOn(WIND_TEMPLE.beam))
      return 'Spirit of Agility kan de lier bedienen. Alleen Spirit of Strength houdt het lang genoeg vol aan dat touw.';
    if (feetOn(WIND_TEMPLE.ledgeB))
      return 'De buis uit de muur blaast altijd. Laat je erin vallen en zweef naar de tempelrichel.';
    if (temple.size.phase === 'small')
      return 'De schone buis bij de blauwe steen blaast een kleine Spirit of Agility omhoog.';
    return 'Het portaal rechtsboven is jullie uitgang. Het blauwe symbool maakt Spirit of Agility licht genoeg voor de wind.';
  }

  getTempleHints(bindings) {
    if (this.opening?.active) return [];
    return this.players.flatMap((player) => {
      const binding = bindings[player.id];
      const target = this.temple.target(player);
      if (!binding || this.respawns[player.id] || this.temple.frozen(player.id)) return [];
      if (!target || !this.temple.canUse(player.id, target)) return [];
      return [{ player, binding, object: this.temple.targetRect(target) }];
    });
  }

  // Mica (HINT button) explains the powers on request; speech bubbles stay light.
  getGateHint() {
    const { gate } = this;
    if (gate.door.state !== 'locked')
      return 'In de geopende poort gloeit een portaal. Stap er allebei in met je interactieknop.';
    if (!gate.blockMoved)
      return 'Dit stenen blok is te zwaar voor Spirit of Agility. Spirit of Strength kan het met de interactieknop verschuiven.';
    if (this.players[AGILITY].x < GATE.tunnel.x)
      return 'Spirit of Agility kan bij een blauw symbool krimpen met de interactieknop en zo door de smalle doorgang.';
    return 'Hendel en mechanisme moeten tegelijk worden vastgehouden: ieder aan een kant van de poort.';
  }

  getGateHints(bindings) {
    if (this.opening?.active) return [];
    return this.players.flatMap((player) => {
      const binding = bindings[player.id];
      const target = this.gate.target(player);
      if (!binding || this.respawns[player.id] || this.gate.frozen(player.id)) return [];
      if (!target || !this.gate.canUse(player.id, target)) return [];
      return [{ player, binding, ...this.gate.tipSpot(player, target) }];
    });
  }

  drawTalk(ctx, bindings = []) {
    const { talk } = this;
    if (!talk || this.time >= talk.until || this.respawns[talk.index]) return;
    const opacity = Math.min(1, (talk.until - this.time) * 5, (this.time - talk.from) * 8);
    const text = talk.text.replace('{button}', bindings[talk.index]?.label ?? 'interactie');
    const player = this.players[talk.index];
    const anchor = { ...player, y: player.y - tipLift(this, talk.index) };
    drawSpeechBubble(ctx, anchor, text, opacity, WORLD, { pointer: true });
  }

  drawMazeSection(ctx, debug, bindings) {
    const reduced = this.motion?.matches;
    const time = reduced ? 0 : this.time;
    drawBackground(ctx);
    ctx.save();
    // A short rumble when a boulder lands or the big find is made.
    if (!reduced && this.time < this.maze.shakeUntil)
      ctx.translate(Math.sin(this.time * 90) * 3, Math.cos(this.time * 70) * 2);
    drawMaze(ctx, this.maze, this.players, time, reduced, WIDTH);
    this.players.forEach((player) => {
      if (this.maze.exited.has(player.id)) return;
      ctx.save();
      ctx.globalAlpha *= this.opening?.playerOpacity ?? 1;
      // Hit by a beetle: flicker red while briefly invulnerable.
      if (this.health[player.id].invulnerable > 0 && Math.floor(this.time * 14) % 2)
        ctx.filter = 'sepia(1) saturate(8) hue-rotate(-45deg) brightness(0.9)';
      drawScaledPlayer(ctx, player);
      ctx.filter = 'none';
      drawCarriedItems(ctx, this.maze, player, this.time);
      ctx.restore();
    });
    drawGateEffects(
      ctx,
      { effects: this.maze.effects.filter((effect) => ['shrink', 'grow'].includes(effect.kind)) },
      this.time,
      reduced,
    );
    drawMazeRewards(ctx, this.maze, this.time, reduced);
    ctx.restore();
    drawMazeHud(ctx, this.maze, WIDTH, GIVE_UP_TIME);
    if (this.maze.result === 'trapped') drawGameOver(ctx, WIDTH, HEIGHT);
    const hints = this.players.flatMap((player) =>
      bindings[player.id] && !this.opening?.active && this.maze.hintTarget(player)
        ? [{ player, binding: bindings[player.id], object: this.maze.hintTarget(player) }]
        : [],
    );
    drawControlHints(ctx, this, hints);
    this.drawTalk(ctx, bindings);
    drawHealth(ctx, this);
    this.opening?.draw(ctx, this.players);
    if (debug) {
      ctx.strokeStyle = '#ff7493';
      [...this.solids, ...this.players].forEach(({ x, y, w, h }) => ctx.strokeRect(x, y, w, h));
    }
  }

  drawGate(ctx, debug, bindings) {
    drawBackground(ctx);
    const time = this.motion?.matches ? 0 : this.time;
    drawGateScene(ctx, this.gate, this.players, time, this.motion?.matches);
    this.players.forEach((player, index) => {
      const respawn = this.respawns[index];
      ctx.save();
      ctx.globalAlpha *= respawn?.playerOpacity ?? this.opening?.playerOpacity ?? 1;
      if (!this.gate.entered.has(index)) drawScaledPlayer(ctx, player);
      ctx.restore();
      respawn?.draw(ctx, [player]);
    });
    drawGateEffects(ctx, this.gate, this.time, this.motion?.matches);
    drawTaskComplete(ctx, this.gate, this.time, WIDTH);
    drawControlHints(ctx, this, this.getGateHints(bindings));
    this.drawTalk(ctx, bindings);
    drawHealth(ctx, this);
    this.opening?.draw(ctx, this.players);
    if (debug) {
      ctx.strokeStyle = '#ff7493';
      [...this.solids, ...this.players].forEach(({ x, y, w, h }) => ctx.strokeRect(x, y, w, h));
    }
  }

  // Something fills the picture on top of the world, so no tip may shine through it.
  get coversTips() {
    return this.crafting.visible || this.crafting.opacity > 0 || this.temple.unclog.visible;
  }

  draw(ctx, debug = false, bindings = []) {
    this.drawSection(ctx, debug, bindings);
    this.autoplay?.draw(ctx);
  }

  drawSection(ctx, debug, bindings) {
    if (this.section === 'gate') {
      this.drawGate(ctx, debug, bindings);
      return;
    }
    if (this.section === 'maze') {
      this.drawMazeSection(ctx, debug, bindings);
      return;
    }
    drawBackground(ctx);
    const sceneryTime = this.motion?.matches ? 0 : this.time;
    const rider = this.vine.occupant;
    const slipAt = this.vineInput[rider?.id]?.slipAt;
    const slipProgress = slipAt ? Math.max(0, 1 - (slipAt - this.time) / SLIP_TIME) : 0;
    const slip = this.motion?.matches ? 0 : slipProgress;
    const wobble = Math.sin(slip * Math.PI) * Math.sin(slip * Math.PI * 8);
    drawQuicksand(ctx, sceneryTime, this.sinking, this.time);
    drawJungleTerrain(ctx, sceneryTime, this.vine, wobble * 10);
    if (this.chasm.monsterAt !== undefined) drawChasmMonster(ctx, this.time - this.chasm.monsterAt);
    drawIntroRunes(ctx, this.energy, this.powers, sceneryTime, this.motion?.matches);
    drawWindTemple(ctx, this.temple, this.players, sceneryTime, this.motion?.matches);
    this.plank.draw(ctx, sceneryTime);
    this.players.forEach((player, index) => {
      const respawn = this.respawns[index];
      ctx.save();
      ctx.globalAlpha *= respawn?.playerOpacity ?? this.opening?.playerOpacity ?? 1;
      if (this.sinking[index]) {
        ctx.beginPath();
        ctx.rect(0, 0, WIDTH, QUICKSAND.y);
        ctx.clip();
      }
      if (slip && player === rider) {
        const { x, y } = this.vine.grip;
        ctx.translate(x, y + Math.max(0, slip - 0.6) * 5);
        ctx.rotate(player.facing * slip ** 2 * 0.26 + wobble * 0.2);
        ctx.translate(-x, -y);
      }
      if (!this.chasm.fallen[index] && !this.temple.entered.has(index))
        drawScaledPlayer(ctx, player);
      ctx.restore();
      respawn?.draw(ctx, [player]);
    });
    drawEnergyFlow(ctx, this.energy, this.players, this.motion?.matches);
    drawEntryRope(ctx, this.temple, this.players);
    drawGateEffects(ctx, { effects: this.demoEffects }, this.time, this.motion?.matches);
    drawGateEffects(ctx, this.temple, this.time, this.motion?.matches);
    const plankHints = this.players.flatMap((player) =>
      bindings[player.id] &&
      !this.respawns[player.id] &&
      !this.sinking[player.id] &&
      !(this.crafting.busy && this.crafting.owner === player.id) &&
      !this.crafting.busy &&
      this.plank.canDiscover(player)
        ? [{ player, binding: bindings[player.id], object: MATERIALS }]
        : [],
    );
    drawControlHints(ctx, this, [
      ...this.getVineHints(bindings),
      ...plankHints,
      ...this.getTempleHints(bindings),
    ]);
    const fallingPlayer = this.players.find(
      ({ id }) =>
        (this.vineInput[id].failedSwing || this.vineInput[id].manualDrop?.quicksandAhead) &&
        !this.sinking[id] &&
        !this.respawns[id],
    );
    const alarmPlayer = slipAt ? rider : fallingPlayer;
    const clearance = alarmPlayer ? QUICKSAND.y - (alarmPlayer.y + alarmPlayer.h) : 0;
    if (clearance > 8) {
      const opacity = slipAt
        ? Math.min(1, 0.35 + slipProgress * 6)
        : Math.min(1, (clearance - 8) / 24);
      drawSpeechBubble(ctx, alarmPlayer, 'Aaahh!', opacity, WORLD, {
        pointer: true,
        beside: true,
      });
    } else if (this.slipMessage?.until > this.time && !this.respawns[this.slipMessage.index]) {
      const { index, until } = this.slipMessage;
      drawSpeechBubble(
        ctx,
        this.players[index],
        SLIP_MESSAGE,
        Math.min(1, (until - this.time) * 5),
        WORLD,
        { pointer: true },
      );
    }
    if (this.plank.speech?.until > this.time && !this.respawns[this.plank.speech.index]) {
      const { index, until } = this.plank.speech;
      drawSpeechBubble(
        ctx,
        this.players[index],
        'Dankjewel!',
        Math.min(1, (until - this.time) * 8),
        WORLD,
        { pointer: true },
      );
    }
    if (this.crafting.state === 'intro' && this.crafting.owner !== null)
      drawSpeechBubble(
        ctx,
        this.players[this.crafting.owner],
        'Hey! Met deze planken kun jij oversteken!',
        1,
        WORLD,
        { pointer: true },
      );
    else if (!(clearance > 8) && !(this.slipMessage?.until > this.time))
      this.drawTalk(ctx, bindings);
    drawHealth(ctx, this);
    if (this.task1At !== undefined)
      drawTaskBanner(
        ctx,
        { title: taskLabel(1), subtitle: 'COMPLETE!' },
        this.time - this.task1At,
        WIDTH,
      );
    if (this.secretBannerAt !== undefined)
      drawSecretBanner(ctx, 2, this.time - this.secretBannerAt, WIDTH);
    drawWindTempleBanners(ctx, this.temple, this.time, WIDTH);
    this.opening?.draw(ctx, this.players);
    if (debug) {
      ctx.strokeStyle = '#ff7493';
      [...this.solids, ...this.players].forEach(({ x, y, w, h }) => ctx.strokeRect(x, y, w, h));
    }
    drawCrafting(ctx, this.crafting, WORLD, this.motion?.matches);
    drawUnclog(ctx, this.temple.unclog, WORLD, bindings, this.motion?.matches, this.players);
  }
}
