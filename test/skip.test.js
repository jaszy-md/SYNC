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

test('Stage 1 can be finished by skipping its six tasks and the secret task', () => {
  const session = createSessionState();
  const stage = new Stage1(characters, () => 0.6, session);
  const tasks = skipAll(stage, 0.5);
  assert.equal(tasks.length, 7);
  assert.equal(tasks[4], 'de secret task, met diamant');
  assert.equal(session.gems.blue, true);
});

for (const [moment, prepare] of [
  ['during the fight', () => {}],
  ['with the key in hand', (stage) => Object.assign(stage, { phase: 'EXIT', keyCarrier: 0 })],
  [
    'against the small guards',
    (stage) => {
      stage.guardian.takeDamage(Infinity);
      run(stage, 3);
      assert.equal(stage.miniGuards.length, 2);
    },
  ],
])
  test(`Stage 1 skips the secret task ${moment}, which gives only the blue diamond`, () => {
    const session = createSessionState();
    const stage = new Stage1(characters, () => 0.6, session);
    for (let i = 0; i < 4; i++) stage.skipTask();
    prepare(stage);
    const { phase } = stage;
    stage.skipTask();
    assert.equal(session.gems.blue, true);
    assert.equal(stage.phase, phase);
    assert.notEqual(stage.currentTask, 'de secret task, met diamant');
    run(stage, 3);
    assert.equal(stage.blaster.gem.state, 'collected');
    assert.equal(stage.taskBanner.secret, true);
    assert.ok(stage.guards.every((guard) => guard.state === 'dead'));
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

test('Stage 2 skips the crossing, the secret task, the pipe and the climb', () => {
  const session = createSessionState();
  const stage = new Stage2(characters, undefined, session);
  const tasks = skipAll(stage);
  assert.equal(tasks.length, 4);
  assert.equal(tasks[1], 'de secret task, met diamant');
  assert.equal(session.gems.green, true);
});

test('playing past a secret task gives no diamond, but the next skip does', () => {
  const session = createSessionState();
  const stage2 = new Stage2(characters, undefined, session);
  stage2.finishCrossing();
  stage2.temple.unclogged = true;
  run(stage2, 2);
  assert.equal(session.gems.green, false);
  stage2.skipTask();
  assert.equal(session.gems.green, true);
  assert.equal(stage2.currentTask, 'omhoog naar het portaal');
  const stage3 = new Stage3(characters, () => 0.6, session);
  stage3.devSkip('terras');
  run(stage3, 2);
  assert.equal(session.gems.gold, false);
  stage3.skipTask();
  assert.equal(session.gems.gold, true);
  assert.equal(stage3.currentTask, 'naar het terras');
});

test('skipping every task from the first stage gives all diamonds and opens Level 5', () => {
  const session = createSessionState();
  let stage;
  for (const Stage of [Stage1, Stage2, Stage3]) {
    stage = new Stage(characters, () => 0.6, session);
    skipAll(stage);
  }
  assert.deepEqual(session.gems, { blue: true, green: true, gold: true });
  assert.equal(stage.destination.route, 'alternate');
});

for (const section of ['gate', 'maze'])
  test(`Stage 2 skips the whole secret task from the ${section}, which gives the green diamond`, () => {
    const session = createSessionState();
    const stage = new Stage2(characters, undefined, session);
    stage.skipTask();
    run(stage, 3);
    stage.enterGate();
    if (section === 'maze') {
      stage.solveGate();
      stage.enterMaze();
    }
    run(stage, 1);
    assert.equal(stage.currentTask, 'de secret task, met diamant');
    stage.skipTask();
    assert.equal(session.gems.green, true);
    run(stage, 5);
    assert.equal(stage.section, 'crossing');
    assert.equal(stage.gemFlight, null);
    assert.equal(stage.currentTask, 'de luchtbuis schoonmaken');
  });

test('Stage 3 skips every task and goes to Level 2 without the earlier diamonds', () => {
  const session = createSessionState();
  const stage = new Stage3(characters, () => 0.6, session);
  const tasks = skipAll(stage);
  assert.equal(tasks[0], 'de ingang openen');
  assert.equal(session.gems.gold, true);
  assert.equal(stage.destination.route, 'regular');
  assert.ok(playerItems(session, 1).includes('sun-staff'));
});

for (const [moment, prepare] of [
  ['while falling', (stage) => (stage.tomb.area = 'gallery')],
  ['before the mummy', () => {}],
  ['during the fight', (stage) => run(stage, 4)],
  ['at the riddle', (stage) => stage.devSkip('kist')],
])
  test(`Stage 3 skips the whole secret task ${moment}, which gives the gold diamond`, () => {
    const session = createSessionState();
    Object.assign(session.gems, { blue: true, green: true });
    const stage = new Stage3(characters, () => 0.6, session);
    stage.devSkip('mummie');
    prepare(stage);
    assert.equal(stage.currentTask, 'de secret task, met diamant');
    stage.skipTask();
    assert.equal(session.gems.gold, true);
    run(stage, 2);
    assert.equal(stage.tomb.area, 'chamber');
    assert.ok(stage.tomb.boss.gone);
    assert.ok(playerItems(session, 0).includes('relic-gauntlet'));
    assert.equal(stage.tomb.door.area, 'terrace');
    // All three diamonds count at the top.
    skipAll(stage);
    assert.equal(stage.destination.route, 'alternate');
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

test('stage 3 announces the entrance as task 1 and Anubis as task 2, also after a skip', () => {
  const stage = new Stage3(characters);
  assert.equal(stage.taskBanner, null);
  stage.skipTask();
  assert.equal(stage.taskBanner.title, 'TASK 01');
  run(stage, 1);
  stage.skipTask();
  assert.equal(stage.taskBanner.title, 'TASK 02', 'the newest banner replaces the previous one');
  const refreshed = new Stage3(characters);
  refreshed.restoreProgress(stage.saveProgress());
  assert.equal(refreshed.taskBanner, null, 'a refresh does not announce finished tasks again');
});
