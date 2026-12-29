import { PortalOpening } from './shared/portal/portalOpening.js';
import { createFacilityHud } from './ui/facilityHud.js';
import './ui/facilityHud.css';
import './ui/jungleTheme.css';
import './ui/egyptTheme.css';
import './ui/wideScreen.css';
import { followScreen } from './ui/wideScreen.js';
import { State, GameState, createSessionState } from './core/gameState.js';
import { InputManager, interactionBindings } from './core/input.js';
import { CHARACTERS } from './entities/player/characters.js';
import { preloadCharacterSprites, preloadImage } from './entities/player/characterAssets.js';
import { BLASTER_GUN_SPRITE } from './stages/stage01/stage01CombatConfig.js';
import { STAGE2_BACKGROUND } from './stages/stage02/stage02.js';
import { AVAILABLE_STAGES, StageManager } from './core/stageManager.js';
import { clearRun, readRun, saveRun } from './core/savedRun.js';
import { destinationFor } from './stages/stage03/stage03Transitions.js';
import { createUI } from './ui/ui.js';
import { preloadTravelerSprites } from './ui/menuTravelers.js';
import { gameplayAudio, homepageMusic } from './core/audio.js';
import { createTipLayer } from './ui/tipLayer.js';
import { bindCraftingInput } from './ui/craftingInput.js';
import { preloadCraftAssets } from './shared/crafting/assetGeometry.js';

followScreen(document.querySelector('#app'));
gameplayAudio.initialize(window);
homepageMusic.initialize(window);

const canvas = document.querySelector('canvas'),
  ctx = canvas.getContext('2d');
const tipLayer = createTipLayer(canvas);
const input = new InputManager(
    window,
    () =>
      state.current === State.PLAYING &&
      !hud.controlsFocused &&
      !stage?.opening?.active &&
      !stage?.exitAnimation,
  ),
  manager = new StageManager();
const debug = new URLSearchParams(location.search).get('debug') === 'true';
const selected = [0, 1];
const FIXED_STEP = 1 / 120;
let stage,
  accumulator = 0,
  lastTime = 0;
const state = new GameState(() => {
  if (state.current !== State.PLAYING) stage?.crafting?.cancelPointer();
  input.clear();
  ui.render();
  hud.sync(state.current);
  remember();
});
const hud = createFacilityHud({ state, getStage: () => stage, returnToWorld });
const craftingInput = bindCraftingInput(
  canvas,
  () => stage,
  () => state.current === State.PLAYING && !stage?.opening?.active && !hud.controlsFocused,
  // Keep the partner's held movement keys intact while the mouse is on the workbench.
  () => input.pressed.delete('Escape'),
);
if (import.meta.hot) import.meta.hot.dispose(() => craftingInput.destroy());
// A test command (npm run stage3:kist etc.) opens at its own point; a refresh continues from there.
const devLaunch = import.meta.env.DEV ? import.meta.env.SYNC_DEV_LAUNCH : undefined;
const launch = devLaunch?.id ?? null;
let starting = false;
// Saves on every pause or screen change and when the page closes, so a refresh can continue.
function remember() {
  // While a stage loads, the screen before it is no longer the place to continue.
  if (starting && state.current !== State.PLAYING) return;
  const inStage = [State.PLAYING, State.PAUSED, State.MAP].includes(state.current);
  const position = inStage
    ? { view: 'stage', stageId: stage.id, progress: stage.saveProgress() }
    : ui.between;
  if (position) saveRun({ ...position, selected, session: manager.session, launch });
  else clearRun();
}
async function start(stageId, saved) {
  gameplayAudio.unlock();
  if (starting) return;
  starting = true;
  const startingState = state.current;
  // Refreshing while the stage still loads must open the stage, not the screen before it.
  const session = stageId === 1 ? createSessionState() : manager.session;
  if (!saved && !devLaunch?.at)
    saveRun({ view: 'stage', stageId, progress: {}, selected, session, launch });
  const characters = selected.map((i) => CHARACTERS[i]);
  try {
    await Promise.all([
      preloadCharacterSprites(characters),
      stageId === 3
        ? Promise.resolve()
        : preloadImage(stageId === 1 ? BLASTER_GUN_SPRITE : STAGE2_BACKGROUND),
      gameplayAudio.preload(),
      stageId === 2 ? preloadCraftAssets() : Promise.resolve(),
    ]);
    if (state.current !== startingState) return;
    input.clear();
    accumulator = 0;
    stage = saved
      ? manager.resume(saved, characters)
      : stageId === 1
        ? manager.newRun(stageId, characters)
        : manager.load(stageId, characters);
    // Dev-only shortcut (npm run stage2:gate etc.); never present in production builds.
    if (import.meta.env.DEV && !saved && devLaunch?.at && stageId === devLaunch.stageId)
      stage.devSkip?.(devLaunch.at);
    stage.opening = new PortalOpening();
    hud.reset();
    ui.resetPanel();
    state.set(State.PLAYING);
  } finally {
    starting = false;
    remember();
  }
}
function resume() {
  ui.resetPanel();
  state.set(State.PLAYING);
  returnToWorld();
}
function returnToWorld() {
  canvas.focus({ preventScroll: true });
  input.clear();
  input.sample(stage?.weaponOwner ?? stage?.blaster?.owner, stage?.gauntletOwner);
  input.endFrame();
  accumulator = 0;
}
// No visible journey or advancing world clock until every initial pose has settled.
await preloadTravelerSprites();
const ui = createUI({
  state,
  input,
  selected,
  start,
  resume,
  getStage: () => stage,
  onHint: () => hud.requestHint(),
});
function pause() {
  if (state.current === State.PLAYING && !stage.exitAnimation) state.set(State.PAUSED);
}
canvas.tabIndex = -1;
canvas.addEventListener('pointerdown', (event) => {
  canvas.focus({ preventScroll: true });
  input.clear();
  if (state.current === State.PLAYING && !stage?.opening?.active && stage?.pointerDown) {
    const area = canvas.getBoundingClientRect();
    stage.pointerDown(
      ((event.clientX - area.left) / area.width) * canvas.width,
      ((event.clientY - area.top) / area.height) * canvas.height,
    );
  }
});
document.querySelector('#pause').addEventListener('click', pause);
document.querySelector('.brand').addEventListener('click', (event) => {
  event.preventDefault();
  if (state.current === State.PLAYING) pause();
  else if (state.current !== State.PAUSED) {
    ui.resetPanel();
    state.set(State.MENU);
  }
});
window.addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
function updateSimulation() {
  // Fixed substeps keep AABB collision stable; button edges are consumed once.
  if (accumulator >= FIXED_STEP) {
    const actions = input.sample(stage.weaponOwner ?? stage.blaster?.owner, stage.gauntletOwner);
    stage.players.forEach((player) => {
      player.inputMethod = input.methodFor(player.id);
    });
    if (stage.crafting?.busy && stage.crafting.owners) {
      for (const owner of stage.crafting.owners)
        actions[owner].crafting = input.sampleCrafting(owner);
    } else if (stage.crafting?.busy && stage.crafting.owner !== null) {
      const owner = stage.crafting.owner;
      actions[owner].crafting = input.sampleCrafting(owner);
    }
    // Stage 2 pipe cleaning: Agility (slot 0) aims with the crafting stick and switches tools.
    if (stage.temple?.unclog?.visible) actions[0].crafting = input.sampleCrafting(0);
    while (accumulator >= FIXED_STEP) {
      const requestedHint = stage.helpMarker;
      stage.update(FIXED_STEP, actions);
      // Only collecting an explicitly requested marker may display text.
      if (requestedHint && !stage.helpMarker) {
        hud.speak(requestedHint.text);
      }
      accumulator -= FIXED_STEP;
      actions.forEach((a) => {
        a.jump = false;
        a.interact = false;
        a.shoot = false;
        if (a.crafting) {
          a.crafting.primary = false;
          a.crafting.cancel = false;
          a.crafting.close = false;
          a.crafting.targetStep = 0;
        }
      });
      if (stage.opening?.active) {
        hud.reset();
        accumulator = 0;
        break;
      }
      if (stage.complete) {
        if (stage.id === 3) ui.prepareDestination(stage.destination);
        else ui.prepareStage(stage.id + 1);
        break;
      }
    }
    input.endFrame();
  }
}

function renderGame(elapsed) {
  if (state.current === State.PLAYING) stage.setRenderFraction?.(accumulator / FIXED_STEP);
  tipLayer.begin(!stage.opening?.active && !stage.exitAnimation && !stage.coversTips);
  stage.draw(
    ctx,
    debug,
    interactionBindings(input.assignments, input.padSessions, stage.gauntletOwner),
  );
  ui.followEnding(stage, canvas);
  hud.update(elapsed);
  if (debug) drawDebugOverlay(elapsed);
}

function drawDebugOverlay(elapsed) {
  ctx.fillStyle = '#050912e8';
  ctx.fillRect(12, 12, 900, 95);
  ctx.fillStyle = '#fff';
  ctx.font = '14px monospace';
  [
    `FPS ${Math.round(1 / (elapsed || 1))} | ${state.current} | gamepads ${input.pads().length}`,
    stage.players
      .map(
        (p) =>
          `${p.character.name}: ${p.x.toFixed(0)},${p.y.toFixed(0)} ${p.grounded ? 'ground' : 'air'}`,
      )
      .join(' | '),
    ...(stage.id === 1
      ? [
          `phase ${stage.phase} | cell ${stage.cell.state} | charge ${stage.charge.toFixed(1)} | door ${stage.door.state}`,
          `bridge ${stage.bridge.active} | sluices ${stage.gateA.active} / ${stage.gateB.active} | help ${!!stage.helpMarker}`,
        ]
      : [`Stage ${stage.id} | solids ${stage.solids.length}`]),
  ].forEach((line, i) => ctx.fillText(line, 24, 34 + i * 21));
}

let panelButtonHeld = false;
function frame(time) {
  const elapsed = Math.min((time - lastTime) / 1000, 0.05);
  lastTime = time;
  const navigation = input.sampleUI();
  const panelButton = input.pads().some((pad) => pad.buttons[8]?.pressed);
  if (
    state.current === State.PLAYING &&
    !stage.exitAnimation &&
    !stage.crafting?.busy &&
    panelButton &&
    !panelButtonHeld
  ) {
    if (hud.controlsFocused) returnToWorld();
    else {
      hud.focusControls();
      input.clear();
    }
  }
  panelButtonHeld = panelButton;
  if (state.current === State.MAP) hud.navigate(navigation);
  else if (state.current === State.PLAYING) {
    if (navigation.menu && !stage.exitAnimation && !stage.crafting?.busy)
      document.querySelector('#pause').click();
  } else ui.navigate(navigation);
  if (input.pressed.has('Escape') && !(state.current === State.PLAYING && stage?.exitAnimation)) {
    if (state.current === State.MAP) hud.closeMap();
    else if (state.current === State.PLAYING && stage.crafting?.busy) {
      /* Owned crafting input handles Escape. */
    } else if (state.current === State.PLAYING && hud.controlsFocused) returnToWorld();
    else if (state.current === State.PLAYING && hud.speechVisible) hud.dismissSpeech();
    else if (state.current === State.PLAYING) pause();
    else if (!ui.closePanel() && state.current === State.PAUSED) resume();
  }
  if (state.current === State.PLAYING) {
    const controlsFocused = !stage.exitAnimation && hud.controlsFocused;
    if (stage.opening?.active) {
      stage.opening.update(elapsed);
      accumulator = 0;
      input.sample(stage.weaponOwner ?? stage.blaster?.owner, stage.gauntletOwner);
      input.endFrame();
      if (!stage.opening.active) input.clear();
    } else if (controlsFocused) {
      hud.navigate(navigation);
      accumulator = 0;
      input.sample(stage.weaponOwner ?? stage.blaster?.owner, stage.gauntletOwner);
      input.endFrame();
    } else {
      accumulator += elapsed;
      updateSimulation();
    }
    renderGame(elapsed);
  } else {
    accumulator = 0;
    input.endFrame();
  }
  requestAnimationFrame(frame);
}
document.querySelector('#app').hidden = false;
async function continueRun(run) {
  selected.splice(0, 2, ...run.selected);
  try {
    if (run.view === 'stage') return await start(run.stageId, run);
    manager.session = run.session;
    if (run.view === 'intro') ui.prepareStage(run.stageId);
    else ui.prepareDestination(destinationFor(run.route, run.session));
  } catch (error) {
    // A save that does not fit must never block the game.
    console.warn('Verdergaan is mislukt; het spel begint opnieuw.', error);
    clearRun();
    manager.session = createSessionState();
    state.set(State.MENU);
  }
}
const savedRun = readRun({ stages: AVAILABLE_STAGES, characterCount: CHARACTERS.length, launch });
if (savedRun) void continueRun(savedRun);
else if (devLaunch) {
  for (const gem of devLaunch.gems) manager.session.gems[gem] = true;
  // A skip point (npm run stage2:portal etc.) opens straight into the game with the default characters.
  if (devLaunch.at) start(devLaunch.stageId);
  else ui.prepareStage(devLaunch.stageId);
} else ui.render();
window.addEventListener('pagehide', remember);
requestAnimationFrame(frame);
