import test from 'node:test';
import assert from 'node:assert/strict';
import { GameState, State } from '../src/core/gameState.js';
import { StageManager } from '../src/core/stageManager.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { createUI } from '../src/ui/ui.js';
import { jungleEntrance } from '../src/ui/screens/completeScreen.js';
import { installUiDom } from '../test-support/uiDom.js';
import { HomepageMusic } from '../src/core/audio.js';
import { musicEnvironment } from '../test-support/musicEnvironment.js';
function setup(t, onHint, music = new HomepageMusic(musicEnvironment())) {
  const dom = installUiDom(t),
    manager = new StageManager(),
    selected = [0, 1];
  let ui, stage;
  const state = new GameState(() => ui.render());
  t.after(() => music.dispose());
  ui = createUI({
    homepageMusic: music,
    // Navigation tests use the DOM adapter; the renderer has its own lifecycle tests.
    createBackground: () => ({ setView() {} }),
    state,
    input: { assignments: [null, null], clear() {} },
    selected,
    start: (id) => {
      stage = (id === 1 ? manager.newRun : manager.load).call(
        manager,
        id,
        selected.map((i) => CHARACTERS[i]),
      );
      ui.resetPanel();
      state.set(State.PLAYING);
    },
    resume: () => {
      ui.resetPanel();
      state.set(State.PLAYING);
    },
    getStage: () => stage,
    onHint,
  });
  ui.render();
  return {
    ...dom,
    music,
    state,
    ui,
    selected,
    get stage() {
      return stage;
    },
  };
}
function startGame(app) {
  app.click('start');
  app.click('next');
  app.click('play');
}

function installAnimationFrame(t) {
  let nextFrame;
  const saved = ['requestAnimationFrame', 'cancelAnimationFrame'].map((name) => [
    name,
    Object.getOwnPropertyDescriptor(globalThis, name),
  ]);
  globalThis.requestAnimationFrame = (callback) => {
    nextFrame = callback;
    return 1;
  };
  globalThis.cancelAnimationFrame = () => {
    nextFrame = undefined;
  };
  t.after(() => {
    for (const [name, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  });
  return (milliseconds) => nextFrame(performance.now() + milliseconds);
}

test('the jungle crew lands on the button and ground, stays apart and waits at the portal', () => {
  for (const config of [
    {
      button: { left: 70, right: 239, top: 332 },
      ground: 505,
      scale: 1.25,
      spriteWidths: [46, 51],
      waitAt: [860, 922],
    },
    {
      button: { left: 35, right: 204, top: 250 },
      ground: 445,
      scale: 0.65,
      spriteWidths: [25, 29],
      waitAt: [186, 227],
    },
    {
      button: { left: 34, right: 203, top: 250 },
      ground: 443,
      scale: 0.48,
      spriteWidths: [19, 21],
      waitAt: [129, 169],
    },
  ]) {
    const { travelers, duration, edge } = jungleEntrance(config);
    const [rear, lead] = travelers;
    assert.equal(rear.sample(0.1), null);
    assert.ok(lead.sample(0.2).y > 3 * lead.sample(0.1).y, 'fall accelerates');
    const bothIdle = (time) =>
      travelers.every(({ sample }) => {
        const pose = sample(time);
        return pose?.grounded && pose.y === config.button.top && pose.distance === 0;
      });
    assert.ok(Array.from({ length: 600 }, (_, tick) => tick / 200).some(bothIdle));
    for (const [i, traveler] of travelers.entries()) {
      const poses = Array.from({ length: Math.ceil(duration * 200) }, (_, frame) =>
        traveler.sample(frame / 200),
      ).filter(Boolean);
      const upperLanding = poses.findIndex((pose) => pose.grounded && pose.y === config.button.top);
      const jump = poses.findIndex((pose, i) => i > upperLanding && !pose.grounded);
      assert.ok(upperLanding > 0 && jump > upperLanding);
      const landingX = poses[upperLanding].x;
      assert.ok(landingX - config.spriteWidths[i] / 2 >= config.button.left);
      assert.ok(landingX + config.spriteWidths[i] / 2 <= config.button.right);
      assert.ok(poses.slice(upperLanding, jump).some((pose) => pose.distance > 0));
      assert.ok(poses[upperLanding].x < edge && poses[jump].x >= edge);
      assert.ok(
        poses
          .slice(jump)
          .some((pose) => pose.grounded && pose.y === config.ground && pose.distance > 0),
      );
      assert.ok(
        poses.every((pose, i) => pose.y <= config.ground && (!i || pose.x >= poses[i - 1].x)),
      );
      assert.equal(traveler.sample(duration + 1).distance, 0);
    }
    assert.deepEqual(
      travelers.map((traveler) => traveler.sample(duration).x),
      config.waitAt,
    );
    for (let time = 0.26; time <= duration; time += 0.01) {
      assert.ok(
        lead.sample(time).x - rear.sample(time).x >=
          (config.spriteWidths[0] + config.spriteWidths[1]) / 2,
      );
    }
  }
});

test('pre-stage screens open with the default crew before any stage is loaded', (t) => {
  const animate = installAnimationFrame(t);
  const app = setup(t);
  app.ui.prepareStage(1);
  assert.match(app.screen.innerHTML, /CHOOSE YOUR LOOK/);
  assert.equal(app.stage, undefined);
  assert.ok(app.game.hidden);
  app.click('character-2');
  app.click('next');
  assert.match(app.screen.innerHTML, /data-stage="1"/);
  assert.match(app.screen.innerHTML, /data-character="max"/);
  assert.equal(app.stage, undefined);
  assert.ok(app.game.hidden);

  app.selected[0] = 0;
  app.ui.prepareStage(2);
  assert.match(app.screen.innerHTML, /STAGE 1 COMPLETED!/);
  assert.doesNotMatch(app.screen.innerHTML, /Zijn jullie klaar voor Stage 2/);
  assert.match(app.screen.innerHTML, /Nog een ronde/);
  assert.match(app.screen.innerHTML, /Hoofdmenu/);
  assert.equal(app.stage, undefined);
  app.click('start-stage-2');
  animate(100);
  assert.equal(app.state.current, State.STAGE_COMPLETE);
  animate(400);
  assert.match(app.screen.innerHTML, /data-stage="2"/);
  assert.equal(app.stage, undefined);
  app.click('play');
  assert.equal(app.stage.id, 2);
  assert.deepEqual(
    app.stage.players.map((p) => p.character),
    CHARACTERS.slice(0, 2),
  );
  assert.equal(app.stage.session.gems.blue, false);
});

test('completion opens the jungle briefing and starts or restarts Stage 2 with the same crew and session', (t) => {
  const animate = installAnimationFrame(t);
  const app = setup(t);
  app.click('start');
  app.click('character-2');
  app.click('next');
  app.click('play');
  const facility = app.stage;
  facility.session.gems.blue = true;
  facility.complete = true;
  app.ui.prepareStage(2);
  assert.match(app.screen.innerHTML, /STAGE 1 COMPLETED!/);
  assert.match(app.screen.innerHTML, /Jullie hebben Stage 1 gehaald!/);
  const introButton = app.document.getElementById('start-stage-2');
  introButton.click();
  introButton.click();
  assert.equal(introButton.disabled, true);
  app.ui.render();
  assert.equal(app.document.getElementById('start-stage-2'), introButton);
  animate(100);
  assert.equal(app.state.current, State.STAGE_COMPLETE);
  animate(400);
  assert.match(app.screen.innerHTML, /TEAM UP/);
  assert.match(app.screen.innerHTML, /data-character="max"/);
  assert.match(app.screen.innerHTML, /Spirit of Agility[\s\S]*Spirit of Strength/);
  assert.equal(app.stage, facility);
  app.click('back');
  assert.equal(app.state.current, State.STAGE_COMPLETE);
  app.click('start-stage-2');
  animate(400);
  app.ui.navigate({ confirm: true });
  assert.equal(app.state.current, State.PLAYING);
  assert.equal(app.stage.id, 2);
  assert.deepEqual(
    app.stage.players.map((p) => p.character),
    facility.players.map((p) => p.character),
  );
  assert.equal(app.stage.session, facility.session);
  app.state.set(State.PAUSED);
  app.click('restart');
  assert.equal(app.stage.id, 2);
  assert.equal(app.stage.session.gems.blue, true);
  app.state.set(State.PAUSED);
  app.click('main-menu');
  startGame(app);
  assert.equal(app.stage.id, 1);
  assert.equal(app.stage.session.gems.blue, false);
});

test('real UI handlers pause/reset the owned music and hide the button outside exact home', async (t) => {
  const env = musicEnvironment(),
    music = new HomepageMusic(env);
  const app = setup(t, undefined, music);
  const button = app.document.getElementById('home-music');
  const attributes = new Map();
  button.setAttribute = (name, value) => attributes.set(name, value);
  await Promise.resolve();
  const audio = env.instances[0];
  assert.equal(audio.paused, false);
  assert.equal(audio.volume, 0.35);
  assert.equal(button.hidden, false);
  for (let i = 0; i < 4; i++) {
    audio.currentTime = 15;
    app.click('home-music');
    assert.equal(audio.paused, true);
    assert.equal(audio.muted, true);
    assert.equal(attributes.get('data-playing'), 'false');
    assert.equal(attributes.get('aria-pressed'), 'true');
    app.ui.render();
    app.click('home-music');
    await Promise.resolve();
    assert.equal(audio.paused, false);
    assert.equal(audio.muted, false);
    assert.equal(attributes.get('data-playing'), 'true');
  }
  app.click('controls');
  assert.equal(audio.paused, true);
  assert.equal(audio.currentTime, 0);
  assert.equal(button.hidden, true);
  app.ui.closePanel();
  assert.equal(audio.paused, false);
  app.click('start');
  assert.equal(audio.paused, true);
  assert.equal(audio.currentTime, 0);
  assert.equal(button.hidden, true);
  app.click('character-2');
  app.click('next');
  app.click('play');
  app.ui.render();
  music.play();
  assert.equal(audio.paused, true);
  assert.equal(button.hidden, true);
  app.state.set(State.MENU);
  assert.equal(audio.paused, false);
  app.click('home-music');
  app.click('start');
  app.state.set(State.MENU);
  assert.equal(button.hidden, false);
  assert.equal(audio.paused, true, 'muted home return stays paused');
  assert.equal(audio.currentTime, 0);
  assert.equal(env.instances.length, 1);
});

test('menu autoplay closes the overlay, starts the stage route and can be stopped again', (t) => {
  const app = setup(t);
  startGame(app);
  app.state.set(State.PAUSED);
  assert.doesNotMatch(app.screen.innerHTML, /id="hint"/);
  app.click('autoplay');
  assert.equal(app.state.current, State.PLAYING);
  assert.ok(app.screen.hidden);
  assert.ok(app.stage.autoplay?.active);
  app.state.set(State.PAUSED);
  assert.match(app.screen.innerHTML, /Autoplay stoppen/);
  app.click('autoplay');
  assert.equal(app.state.current, State.PLAYING);
  assert.ok(!app.stage.autoplay?.active);
});

test('home advances through character selection and stage briefing before loading Stage 01', (t) => {
  const app = setup(t);
  assert.equal(app.state.current, State.MENU);
  assert.ok(!app.screen.hidden && app.game.hidden);
  app.click('start');
  assert.equal(app.state.current, State.SETUP);
  assert.equal(app.stage, undefined);
  assert.match(app.screen.innerHTML, /CHOOSE YOUR LOOK/);
  app.click('player-0');
  app.click('character-2');
  app.click('player-1');
  app.click('character-3');
  assert.deepEqual(app.selected, [2, 3]);
  app.click('next');
  assert.equal(app.stage, undefined, 'briefing has not started gameplay');
  assert.match(app.screen.innerHTML, /TEAM UP/);
  assert.match(app.screen.innerHTML, /data-character="max"/);
  assert.match(app.screen.innerHTML, /data-character="lucas"/);
  assert.match(app.screen.innerHTML, /HIGH JUMP/);
  assert.match(app.screen.innerHTML, /SHOOTING/);
  app.click('setup-menu');
  assert.match(app.screen.innerHTML, /Systeem en instellingen/);
  app.click('controls');
  app.click('save-controls');
  assert.match(app.screen.innerHTML, /Systeem en instellingen/);
  app.click('panel-back');
  assert.match(app.screen.innerHTML, /TEAM UP/);
  app.click('setup-menu');
  app.click('controls');
  app.ui.navigate({ back: true });
  assert.match(app.screen.innerHTML, /Systeem en instellingen/);
  app.ui.navigate({ back: true });
  assert.match(app.screen.innerHTML, /TEAM UP/);
  assert.deepEqual(app.selected, [2, 3]);
  assert.equal(app.stage, undefined);
  app.click('back');
  assert.equal(app.state.current, State.SETUP);
  assert.deepEqual(app.selected, [2, 3]);
  assert.match(app.screen.innerHTML, /CHOOSE YOUR LOOK/);
  app.click('next');
  app.click('play');
  assert.equal(app.state.current, State.PLAYING);
  assert.ok(app.screen.hidden && !app.game.hidden);
  assert.deepEqual(
    app.stage.players.map((p) => p.character),
    [CHARACTERS[2], CHARACTERS[3]],
  );
  assert.equal(app.stage.phase, 'SYMBOLS');
  assert.ok(app.document.getElementById('app').classList.contains('facility-session'));
});
test('TEAM UP menu returns home without starting a stage or losing character choices', (t) => {
  const app = setup(t);
  app.click('start');
  app.click('character-4');
  app.click('next');
  app.click('setup-menu');
  app.click('main-menu');
  assert.equal(app.state.current, State.MENU);
  assert.equal(app.stage, undefined);
  assert.equal(app.selected[0], 4);
  assert.ok(app.game.hidden);
});

test('pause controls save/back and resume preserve the stage while main menu returns home', (t) => {
  const app = setup(t);
  startGame(app);
  const stage = app.stage;
  stage.progress.hintUnlocked = true;
  app.state.set(State.PAUSED);
  assert.ok(!app.screen.hidden && !app.game.hidden);
  app.click('controls');
  app.click('save-controls');
  assert.equal(app.state.current, State.PAUSED);
  assert.equal(app.stage, stage);
  app.click('controls');
  app.ui.navigate({ back: true });
  assert.equal(app.state.current, State.PAUSED);
  app.ui.navigate({ back: true });
  assert.equal(app.state.current, State.PLAYING);
  assert.equal(app.stage, stage);
  assert.ok(stage.progress.hintUnlocked);
  app.state.set(State.PAUSED);
  app.click('resume');
  assert.equal(app.state.current, State.PLAYING);
  assert.equal(app.stage, stage);
  app.state.set(State.PAUSED);
  app.click('main-menu');
  assert.equal(app.state.current, State.MENU);
  assert.ok(app.game.hidden && !app.screen.hidden);
  assert.ok(!app.document.getElementById('app').classList.contains('facility-session'));
});
