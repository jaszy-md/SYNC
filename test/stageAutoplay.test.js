import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage1 } from '../src/stages/stage01/stage01.js';
import { Stage2 } from '../src/stages/stage02/stage02.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { createSessionState } from '../src/core/gameState.js';
import { idle } from '../test-support/stage.js';

const STEP = 1 / 120;
const crew = CHARACTERS.slice(0, 2);

// Mirrors the main loop: the world waits while an entry portal plays.
function play(stage, seconds, finished, inputs = () => [idle(), idle()]) {
  for (let i = 0; i < seconds / STEP && !finished(); i++) {
    if (stage.opening?.active) stage.opening.update(STEP);
    else stage.update(STEP, inputs(i));
  }
}

test('Stage 01 autoplay finishes every task for each symbol code', () => {
  for (const first of [0, 0.4, 0.9])
    for (const second of [0, 0.9]) {
      let call = 0;
      const stage = new Stage1(crew, () => [first, second][call++ % 2]);
      stage.startAutoplay();
      play(stage, 240, () => stage.complete);
      assert.equal(stage.complete, true, `${stage.autoplay?.label} (${first}, ${second})`);
      assert.equal(stage.session.gems.blue, true);
      assert.ok(stage.guards.every((guard) => guard.state === 'dead'));
      assert.ok(stage.health.every((health) => health.value > 0));
    }
});

test('Stage 01 autoplay also finishes when the blue diamond was already found', () => {
  const session = createSessionState();
  session.gems.blue = true;
  const stage = new Stage1(crew, () => 0.6, session);
  stage.startAutoplay();
  play(stage, 240, () => stage.complete);
  assert.equal(stage.complete, true, stage.autoplay?.label);
});

test('Stage 01 autoplay shows typical mistakes before the right solution', () => {
  const stage = new Stage1(crew, () => 0);
  stage.startAutoplay();
  const seen = new Set();
  let charge = 0;
  let bridge = false;
  let still = 0;
  play(stage, 240, () => {
    if (stage.symbolPuzzle.ping) seen.add('wrong symbol');
    if (bridge && !stage.bridge.active) seen.add('bridge lost its power');
    if (charge > 1 && stage.charge === 0 && stage.phase === 'CHARGE')
      seen.add('released too early');
    if (stage.health[1].value < 4) seen.add('hit by a guard');
    bridge = stage.bridge.active;
    charge = stage.charge;
    // Nobody stands still for long while a guard is on its way.
    const threatened = stage.guards.some((guard) => guard.active);
    const idling = stage.players.some((player) => player.grounded && player.vx === 0);
    still = threatened && idling ? still + STEP : 0;
    assert.ok(still < 1, `${stage.autoplay?.label}: stood still during an attack`);
    return stage.complete;
  });
  assert.equal(stage.complete, true);
  assert.deepEqual([...seen].sort(), [
    'bridge lost its power',
    'hit by a guard',
    'released too early',
    'wrong symbol',
  ]);
});

test('Stage 02 autoplay shows both falls into the quicksand before the plank bridge', () => {
  const stage = new Stage2(crew);
  stage.startAutoplay();
  const falls = [];
  play(stage, 120, () => {
    stage.sinking.forEach((sinking, id) => {
      if (sinking && falls.at(-1) !== id) falls.push(id);
    });
    return stage.plank.state === 'placed';
  });
  assert.equal(stage.plank.state, 'placed');
  assert.deepEqual(falls, [1, 0]);
  assert.deepEqual(
    stage.health.map((health) => health.value),
    [3, 3],
  );
});

for (const reduced of [false, true])
  test(`Stage 02 autoplay finishes the crossing, the secret maze and the temple (reduced motion: ${reduced})`, (t) => {
    const original = globalThis.matchMedia;
    globalThis.matchMedia = () => ({ matches: reduced });
    t.after(() => {
      globalThis.matchMedia = original;
    });
    const stage = new Stage2(crew);
    stage.startAutoplay();
    const sections = new Set();
    // Pressing buttons meanwhile must not disturb the demo.
    play(
      stage,
      360,
      () => {
        sections.add(stage.section);
        return !stage.autoplay?.active;
      },
      (i) => [
        { ...idle(), move: i % 2 ? 1 : -1, jump: true, interact: true },
        { ...idle(), move: 1, interactHeld: true },
      ],
    );
    assert.ok(stage.autoplay, 'the run was not reset');
    assert.notEqual(stage.temple.doneAt, null, stage.autoplay.label);
    assert.deepEqual([...sections], ['crossing', 'gate', 'maze']);
    assert.equal(stage.progress.secretPart1 && stage.progress.secretPart2, true);
    assert.equal(stage.session.gems.green, true);
    play(stage, 3, () => stage.complete);
    assert.equal(stage.complete, true, 'the stage continues to the Stage 3 transition');
  });

test('Stage 02 autoplay skips the secret task when its diamond was already found', () => {
  const session = createSessionState();
  session.gems.green = true;
  const stage = new Stage2(crew, undefined, session);
  stage.startAutoplay();
  play(stage, 360, () => !stage.autoplay?.active || stage.section !== 'crossing');
  assert.equal(stage.section, 'crossing');
  assert.notEqual(stage.temple.doneAt, null, stage.autoplay?.label);
});

test('autoplay restarts the stage, and stopping it gives the controls back in the same run', () => {
  for (const Stage of [Stage1, Stage2]) {
    const stage = new Stage(crew);
    assert.equal(stage.autoplay, null);
    play(stage, 1, () => false);
    stage.startAutoplay();
    assert.equal(stage.time, 0);
    assert.equal(stage.opening.active, true);
    play(stage, 2.2, () => false);
    const { time } = stage;
    stage.stopAutoplay();
    const [player] = stage.players;
    play(stage, 1, () => player.grounded);
    const { x } = player;
    stage.update(STEP, [{ ...idle(), move: -1 }, idle()]);
    assert.ok(player.x < x);
    assert.ok(stage.time > time);
    assert.equal(stage.autoplay, null);
  }
});
