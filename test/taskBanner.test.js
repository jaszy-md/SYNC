import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage1 } from '../src/stages/stage01/stage01.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { Stage2 } from '../src/stages/stage02/stage02.js';
import { idle } from '../test-support/stage.js';

test('stage 1 shows a TASK 0n COMPLETE banner each time a phase is finished', () => {
  const stage = new Stage1(CHARACTERS.slice(0, 2));
  stage.update(
    1 / 60,
    stage.players.map(() => idle()),
  );
  assert.equal(stage.taskBanner, undefined);
  stage.phase = 'ENTRY';
  stage.update(
    1 / 60,
    stage.players.map(() => idle()),
  );
  assert.equal(stage.taskBanner.task, 1);
  stage.phase = 'TRANSFER';
  stage.update(
    1 / 60,
    stage.players.map(() => idle()),
  );
  assert.equal(stage.taskBanner.task, 2);
});

test('stage 2 marks task 01 complete once the crossing planks give way', () => {
  const stage = new Stage2(CHARACTERS.slice(0, 2));
  stage.opening?.update(99);
  stage.update(
    1 / 60,
    stage.players.map(() => idle()),
  );
  assert.equal(stage.task1At, undefined);
  stage.plank.safeCheckpoint = true;
  stage.update(
    1 / 60,
    stage.players.map(() => idle()),
  );
  assert.ok(stage.task1At > 0);
});

test('stage 1 shows SECRET TASK COMPLETE once the blue diamond lands in the HUD', () => {
  const stage = new Stage1(CHARACTERS.slice(0, 2));
  const step = () =>
    stage.update(
      1 / 60,
      stage.players.map(() => idle()),
    );
  step();
  stage.blaster.gem.state = 'flying';
  step();
  assert.equal(stage.taskBanner?.secret, undefined);
  stage.blaster.gem.state = 'collected';
  step();
  assert.equal(stage.taskBanner.secret, true);
});
