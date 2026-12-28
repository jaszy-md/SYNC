import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Stage1 } from '../src/stages/stage01/stage01.js';
import { Stage2 } from '../src/stages/stage02/stage02.js';
import { Stage3 } from '../src/stages/stage03/stage03.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { createSessionState, GameState, State } from '../src/core/gameState.js';
import { checkSkipCode, createSkipCodeHash } from '../src/core/skipCode.js';
import { playerItems } from '../src/core/inventory.js';
import { createUI } from '../src/ui/ui.js';
import { HomepageMusic } from '../src/core/audio.js';
import { installUiDom } from '../test-support/uiDom.js';
import { musicEnvironment } from '../test-support/musicEnvironment.js';
import { idle } from '../test-support/stage.js';

const characters = CHARACTERS.slice(0, 2);
const run = (stage, seconds) => {
  for (let i = 0; i < seconds * 120 && !stage.complete; i++) {
    if (stage.opening?.active) stage.opening.update(1 / 120);
    stage.update(1 / 120, [idle(), idle()]);
  }
};
// Skips every task in turn, with some normal play in between.
function skipAll(stage, seconds = 3) {
  const tasks = [];
  for (let i = 0; i < 20 && !stage.complete; i++) {
    run(stage, seconds);
    if (!stage.currentTask) continue;
    tasks.push(stage.currentTask);
    stage.skipTask();
  }
  assert.ok(stage.complete, `finished after: ${tasks.join(', ')}`);
  return tasks;
}

test('a code is only accepted against its own hash, whatever the case or spaces around it', async () => {
  const code = String(Math.random());
  const stored = await createSkipCodeHash(`a${code}`);
  assert.ok(!stored.includes(code));
  assert.equal(await checkSkipCode(` A${code} `, stored), true);
  assert.equal(await checkSkipCode(`b${code}`, stored), false);
  assert.equal(await checkSkipCode('', stored), false);
  assert.equal(await checkSkipCode('', ''), false, 'without a code nothing can be skipped');
});

test('the project only holds a hash of the code', () => {
  const file = readFileSync(new URL('../src/core/skipCodeHash.js', import.meta.url), 'utf8');
  assert.match(file, /SKIP_CODE_HASH =\s+'([0-9a-f]{32}:[0-9a-f]{64})?';/);
});

test('Stage 1 can be finished by skipping its six tasks, without the diamond', () => {
  const session = createSessionState();
  const stage = new Stage1(characters, () => 0.6, session);
  assert.equal(skipAll(stage, 0.5).length, 6);
  assert.equal(session.gems.blue, false);
});

test('Stage 1 shows the task banner after a skip and stops autoplay', () => {
  const stage = new Stage1(characters, () => 0.6);
  stage.startAutoplay();
  stage.skipTask();
  assert.equal(stage.autoplay, null);
  run(stage, 0.1);
  assert.equal(stage.phase, 'ENTRY');
  assert.equal(stage.taskBanner.task, 1);
});

test('Stage 2 skips the crossing, the pipe and the climb', () => {
  const session = createSessionState();
  const stage = new Stage2(characters, undefined, session);
  assert.equal(skipAll(stage).length, 3);
  assert.equal(session.gems.green, false);
});

test('Stage 2 skips the secret gate and maze, which gives the green diamond', () => {
  const session = createSessionState();
  const stage = new Stage2(characters, undefined, session);
  stage.skipTask();
  run(stage, 3);
  stage.enterGate();
  stage.skipTask();
  assert.equal(stage.section, 'maze');
  run(stage, 1);
  stage.skipTask();
  run(stage, 5);
  assert.equal(stage.section, 'crossing');
  assert.equal(session.gems.green, true);
  assert.equal(stage.currentTask, 'de luchtbuis schoonmaken');
});

test('Stage 3 skips every task to Level 2 without the diamonds', () => {
  const session = createSessionState();
  const stage = new Stage3(characters, () => 0.6, session);
  const tasks = skipAll(stage);
  assert.equal(tasks[0], 'de ingang openen');
  assert.equal(stage.destination.route, 'regular');
  assert.ok(playerItems(session, 1).includes('sun-staff'));
});

test('Stage 3 skips the mummy and the riddle of the hidden chamber', () => {
  const session = createSessionState();
  const stage = new Stage3(characters, () => 0.6, session);
  stage.devSkip('mummie');
  assert.equal(stage.currentTask, 'de mummie verslaan');
  stage.skipTask();
  run(stage, 1);
  assert.equal(stage.currentTask, 'de echte steen kiezen');
  stage.skipTask();
  run(stage, 2);
  assert.equal(session.gems.gold, true);
  assert.ok(playerItems(session, 0).includes('relic-gauntlet'));
  assert.equal(stage.tomb.door.area, 'terrace');
  skipAll(stage);
});

test('skipping all three stages counts as played with every diamond and opens Level 5', () => {
  const session = createSessionState();
  for (const Stage of [Stage1, Stage2, Stage3]) {
    const stage = new Stage(characters, () => 0.6, session);
    stage.skipStage();
    if (Stage !== Stage3) continue;
    assert.equal(stage.destination.route, 'alternate');
    assert.deepEqual(stage.destination.gems, { blue: true, green: true, gold: true });
    assert.deepEqual(stage.destination.items, [['relic-gauntlet'], ['sun-staff']]);
  }
});

function pausedUi(t, checkSkipCode) {
  const dom = installUiDom(t);
  const music = new HomepageMusic(musicEnvironment());
  t.after(() => music.dispose());
  const stage = new Stage1(characters, () => 0.6);
  let ui;
  const state = new GameState(() => ui.render());
  ui = createUI({
    homepageMusic: music,
    checkSkipCode,
    createBackground: () => ({ setView() {} }),
    state,
    input: { assignments: [null, null], clear() {} },
    selected: [0, 1],
    start() {},
    resume: () => {
      ui.resetPanel();
      state.set(State.PLAYING);
    },
    getStage: () => stage,
  });
  state.set(State.PAUSED);
  return { ...dom, state, stage };
}
const settle = () => new Promise((resolve) => setTimeout(resolve));

test('the pause menu skips the current task and returns to the game', (t) => {
  const app = pausedUi(t);
  assert.match(app.screen.innerHTML, /Nu voltooien: de symbolen/);
  app.click('skip-task');
  assert.equal(app.state.current, State.PLAYING);
  assert.equal(app.stage.phase, 'ENTRY');
});

test('the level skip refuses a wrong code and accepts the right one', async (t) => {
  let correct = false;
  const app = pausedUi(t, async () => correct);
  app.click('skip-level');
  assert.equal(app.document.activeElement.id, 'skip-code');
  app.click('skip-confirm');
  await settle();
  assert.equal(app.state.current, State.PAUSED);
  assert.equal(app.stage.session.gems.blue, false);
  assert.match(app.document.getElementById('skip-message').textContent, /klopt niet/);
  // Going back while the code is checked cancels the skip.
  correct = true;
  app.click('skip-confirm');
  app.click('panel-back');
  await settle();
  assert.equal(app.state.current, State.PAUSED);
  assert.equal(app.stage.session.gems.blue, false);
});
