import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { createSessionState } from '../src/core/gameState.js';
import { playerItems } from '../src/core/inventory.js';
import { clearRun, readRun, saveRun } from '../src/core/savedRun.js';
import { AVAILABLE_STAGES, StageManager } from '../src/core/stageManager.js';
import { idle } from '../test-support/stage.js';

const characters = CHARACTERS.slice(0, 2);
const options = { stages: AVAILABLE_STAGES, characterCount: CHARACTERS.length };
function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
    values,
  };
}
const run = (stage, seconds) => {
  for (let i = 0; i < seconds * 120 && !stage.complete; i++) {
    if (stage.opening?.active) stage.opening.update(1 / 120);
    stage.update(1 / 120, [idle(), idle()]);
  }
};
// Exactly what a refresh does: write, read back and build everything again.
function refresh(manager) {
  const storage = memoryStorage();
  const stage = manager.current;
  saveRun(
    {
      view: 'stage',
      stageId: stage.id,
      progress: stage.saveProgress(),
      selected: [0, 1],
      session: manager.session,
    },
    storage,
  );
  const next = new StageManager();
  next.resume(readRun(options, storage), characters);
  return next;
}
const begin = (id, gems = {}) => {
  const manager = new StageManager();
  Object.assign(manager.session.gems, gems);
  manager.load(id, characters);
  return manager;
};
function finish(stage) {
  for (let i = 0; i < 20 && !stage.complete; i++) {
    run(stage, 3);
    stage.skipTask();
  }
  assert.ok(stage.complete);
}

for (const id of AVAILABLE_STAGES)
  test(`a refresh after every task of Stage ${id} continues at the same task`, () => {
    let manager = begin(id, { blue: id > 1 });
    const tasks = [];
    for (let i = 0; i < 20 && !manager.current.complete; i++) {
      run(manager.current, 3);
      const { currentTask } = manager.current;
      if (!currentTask) continue;
      const { session } = manager;
      manager = refresh(manager);
      assert.equal(manager.current.currentTask, currentTask);
      assert.deepEqual(manager.session, session);
      run(manager.current, 1);
      assert.equal(manager.current.currentTask, currentTask, 'and stays there');
      assert.ok(manager.current.health.every((h) => h.value === h.max));
      tasks.push(currentTask);
      manager.current.skipTask();
    }
    assert.ok(manager.current.complete, tasks.join(', '));
    assert.equal(new Set(tasks).size, tasks.length);
  });

test('Stage 1 keeps the blaster and its beaten guards, with the diamond still to pick up', () => {
  const stage1 = begin(1);
  const stage = stage1.current;
  for (let i = 0; i < 4; i++) stage.skipTask();
  assert.equal(stage.phase, 'KEY');
  stage.blaster.owner = stage.players.find((p) => p.abilities.useBlaster).id;
  assert.equal(refresh(stage1).current.guardian.state, 'entering', 'a running fight starts again');
  stage.guardian.state = 'dead';
  stage.updateMiniSpawns(0);
  stage.miniGuards.forEach((guard) => (guard.state = 'dead'));
  const again = refresh(stage1);
  assert.equal(again.current.blaster.owner, stage.blaster.owner);
  run(again.current, 2);
  const { gem } = again.current.blaster;
  assert.equal(gem.state, 'available');
  assert.ok(gem.vy === 0 && gem.x > 0, 'the diamond lies still');
  assert.ok(again.current.guards.every((guard) => guard.state === 'dead'));
  gem.state = 'flying';
  assert.equal(refresh(again).session.gems.blue, true, 'also while it flies to the panel');
});

test('Stage 2 continues in the gate, in the maze and after the diamond', () => {
  const manager = begin(2);
  const stage = manager.current;
  stage.skipTask();
  stage.enterGate();
  assert.equal(refresh(manager).current.section, 'gate');
  stage.solveGate();
  stage.enterMaze();
  assert.equal(refresh(manager).current.section, 'maze');
  stage.skipTask();
  const again = refresh(manager);
  assert.equal(again.current.section, 'crossing');
  assert.equal(again.session.gems.green, true);
  finish(again.current);
});

test('Stage 3 keeps the diamond, staff and gauntlet and every room of the tomb', () => {
  for (const [point, area, task] of [
    ['staf', 'gallery', 'de zonnestaf pakken'],
    ['mummie', 'chamber', 'de secret task, met diamant'],
    ['kist', 'chamber', 'de secret task, met diamant'],
    ['terras', 'terrace', 'de secret task, met diamant'],
    ['top', 'summit', 'de diamanten in het altaar'],
  ]) {
    const manager = begin(3);
    manager.current.devSkip(point);
    const { current, session } = refresh(manager);
    assert.equal(current.tomb.area, area, point);
    assert.equal(current.currentTask, task, point);
    assert.equal(session.gems.gold, point === 'top');
    run(current, 1);
    assert.ok(
      current.players.every((p) => p.grounded),
      point,
    );
  }
  const manager = begin(3);
  manager.current.devSkip('kist');
  manager.current.skipTask();
  const again = refresh(manager);
  assert.equal(again.session.gems.gold, true);
  assert.ok(playerItems(again.session, 1).includes('sun-staff'));
  assert.ok(playerItems(again.session, 0).includes('relic-gauntlet'));
  assert.equal(again.current.tomb.door.area, 'terrace');
});

test('after the fall from the top a refresh keeps the way to Level 2 open', () => {
  const manager = begin(3);
  manager.current.devSkip('top');
  manager.current.skipTask();
  run(manager.current, 8);
  assert.equal(manager.current.currentTask, 'door de deur naar Level 2');
  const { current } = refresh(manager);
  assert.equal(current.currentTask, 'door de deur naar Level 2');
  finish(current);
  assert.equal(current.destination.route, 'regular');
});

test('a missing, broken or outdated save is ignored', () => {
  const storage = memoryStorage();
  const good = { view: 'intro', stageId: 2, selected: [2, 3], session: createSessionState() };
  assert.equal(readRun(options, storage), null);
  saveRun(good, storage);
  assert.deepEqual(readRun(options, storage).selected, [2, 3]);
  const [key] = storage.values.keys();
  const saved = JSON.parse(storage.getItem(key));
  for (const broken of [
    '{',
    'null',
    '[]',
    JSON.stringify({ ...saved, version: 0 }),
    JSON.stringify({ ...saved, stageId: 9 }),
    JSON.stringify({ ...saved, selected: [0, 99] }),
    JSON.stringify({ ...saved, session: {} }),
  ]) {
    storage.setItem(key, broken);
    assert.equal(readRun(options, storage), null, broken);
  }
  saveRun(good, storage);
  clearRun(storage);
  assert.equal(readRun(options, storage), null);
  // A test command only continues its own run, and a normal visit never continues one.
  saveRun({ ...good, launch: 7 }, storage);
  assert.equal(readRun(options, storage), null);
  assert.equal(readRun({ ...options, launch: 8 }, storage), null);
  assert.equal(readRun({ ...options, launch: 7 }, storage).stageId, 2);
  const blocked = {
    getItem() {
      throw new Error('blocked');
    },
    setItem() {
      throw new Error('blocked');
    },
  };
  saveRun(good, blocked);
  assert.equal(readRun(options, blocked), null);
});
