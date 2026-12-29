import test from 'node:test';
import assert from 'node:assert/strict';
import { getStage01ControlHints } from '../src/stages/stage01/hints/controlHints.js';
import {
  getStage01Communication,
  getStage01Hint,
} from '../src/stages/stage01/hints/stage01Hints.js';
import { interactionBindings } from '../src/core/input.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { getPlayerSpriteBounds } from '../src/entities/player/playerRenderer.js';
import { drawControlHints, TIP, tipLift, tipPulse } from '../src/ui/controlHints.js';
import { stage01Config } from '../src/stages/stage01/stage01Config.js';
import { makeStage, placeAt, moveAway, solveSymbols } from '../test-support/stage.js';
import { energyPuzzleConfig } from '../src/stages/stage01/puzzles/energyPuzzle/energyPuzzleConfig.js';
const hints = (stage) => getStage01ControlHints(stage, interactionBindings([null, null]));

const recorder = () => {
  const calls = [];
  const gradient = { addColorStop() {} };
  const ctx = new Proxy(
    {
      canvas: { width: 1200 },
      measureText: (label) => ({ width: label.length * 6 }),
      createLinearGradient: () => gradient,
    },
    {
      get: (target, key) => target[key] ?? ((...args) => void calls.push([key, ...args])),
    },
  );
  const of = (name) => calls.filter(([n]) => n === name);
  return { ctx, calls, of, texts: () => of('fillText').map(([, t]) => t) };
};
const playersAt = (...xs) =>
  xs.map((x, id) => ({
    ...{ id, x, y: 444, w: 28, h: 56, grounded: true },
    character: CHARACTERS[id],
  }));
const lever = { x: 190, y: 440, w: 40, h: 60 };
// Draws a few frames and returns the center of every tip in the last one.
const drawTips = (stage, hints, options, frames = 5) => {
  const { ctx, calls, of, texts } = recorder();
  for (let i = 0; i < frames; i++) {
    stage.time += 0.05;
    calls.length = 0;
    drawControlHints(ctx, stage, hints, options);
  }
  return { texts, tips: of('translate').map(([, x, y]) => ({ x, y })), of };
};

test('control tips draw one current key per player and fade out', () => {
  const stage = { id: 1, time: 0 };
  const players = playersAt(200, 600);
  const other = { ...lever, x: 590 };
  const hintsFor = (bindings) =>
    // Two objects in reach still give a single tip.
    bindings.flatMap((binding, id) => [
      { player: players[id], binding, object: [lever, other][id] },
      { player: players[id], binding, object: { ...lever, x: 400 } },
    ]);
  const first = drawTips(stage, hintsFor(interactionBindings([null, null])));
  assert.deepEqual(first.texts(), ['E'], 'Enter is drawn as an arrow, not as a word');
  assert.deepEqual(
    first.tips.map(({ x }) => x),
    [210, 610],
    'each tip takes the nearest object',
  );
  assert.equal(first.of('arc').length, 0);
  const pads = new Map([
    [0, { id: 'DualSense' }],
    [1, { id: 'DualSense' }],
  ]);
  const both = drawTips(stage, hintsFor(interactionBindings([0, 1], pads)));
  assert.deepEqual(both.texts(), ['□', '□']);
  assert.equal(both.of('arc').length, 3, 'one dot for player 1 and two for player 2');
  const single = drawTips(stage, hintsFor(interactionBindings([0, null], pads)));
  assert.equal(single.of('arc').length, 0, 'no dots when the keys already differ');
  assert.ok(drawTips(stage, [], {}, 1).tips.length, 'fade-out still paints on the first frame');
  assert.equal(drawTips(stage, []).tips.length, 0);
});

test('a tip hangs still above its object while the player walks, jumps, crouches or shrinks', () => {
  const [binding] = interactionBindings([null, null]);
  const stage = { id: 2, time: 0 };
  const [player] = playersAt(200);
  const [start] = drawTips(stage, [{ player, binding, object: lever }]).tips;
  assert.equal(start.x, 210);
  const idle = getPlayerSpriteBounds(player, 'idle');
  assert.ok(start.y + TIP.size / 2 < idle.y, 'clear of a standing head');
  for (const change of [
    { x: 180 },
    { y: 380, grounded: false },
    { y: 468, h: 32 },
    { y: 478, h: 22, w: 11 },
  ]) {
    const { tips } = drawTips(stage, [
      { player: { ...player, ...change }, binding, object: { ...lever } },
    ]);
    assert.deepEqual(tips, [start]);
  }
  // Only the glow changes with time, and the tip stays inside the picture at the edge.
  assert.notEqual(tipPulse(0), tipPulse(0.9));
  const edge = drawTips({ id: 2, time: 0 }, [{ player, binding, object: { ...lever, x: -20 } }]);
  assert.ok(edge.tips[0].x >= TIP.size / 2);
});

test('two players at one object get their tips side by side, and speech stays above them', () => {
  const bindings = interactionBindings([null, null]);
  const players = playersAt(190, 205);
  const stage = { id: 3, time: 0, players };
  const { tips } = drawTips(
    stage,
    players.map((player, id) => ({ player, binding: bindings[id], object: lever })),
  );
  assert.equal(tips.length, 2);
  assert.ok(tips[1].x - tips[0].x >= TIP.size);
  assert.equal(tips[0].y, tips[1].y);
  assert.ok(players[0].y - tipLift(stage, 0) <= tips[0].y - TIP.size / 2 + 1e-9);
  players[0].x = 600;
  assert.equal(tipLift(stage, 0), 0);
});

test('symbol hints require range and the correct role and disappear after completion', () => {
  const stage = makeStage(),
    [explorer, tech] = stage.players,
    clue = stage.symbolPuzzle.clue;
  stage.players.forEach((player) => moveAway(player, clue));
  assert.deepEqual(hints(stage), []);
  placeAt(tech, clue);
  assert.deepEqual(hints(stage), []);
  placeAt(explorer, clue);
  assert.ok(hints(stage).some((h) => h.player === explorer && h.object === clue));
  stage.interact(explorer);
  assert.ok(!hints(stage).some((h) => h.object === clue));
  const block = stage.symbolPuzzle.symbolBlocks.find(
    (b) => b.symbol === stage.symbolPuzzle.code[0],
  );
  placeAt(tech, block);
  assert.ok(hints(stage).some((h) => h.player === tech && h.object === block));
  moveAway(explorer, clue);
  assert.ok(!hints(stage).some((h) => h.object === block));
  solveSymbols(stage);
  assert.ok(!hints(stage).some((h) => stage.symbolPuzzle.symbolBlocks.includes(h.object)));
});
test('usable battery, winch and exit hints follow role, input assignment and progression', () => {
  const stage = makeStage(),
    [explorer, tech] = stage.players;
  solveSymbols(stage);
  stage.players.forEach((player) => placeAt(player, stage.cell));
  assert.ok(hints(stage).some((h) => h.player === tech && h.object === stage.cell));
  assert.ok(!hints(stage).some((h) => h.player === explorer && h.object === stage.cell));
  stage.interact(tech);
  assert.ok(!hints(stage).some((h) => h.object === stage.cell));
  placeAt(tech, stage.socketA);
  stage.interact(tech);
  placeAt(explorer, stage.winch);
  const bindings = interactionBindings([2, null]);
  const winchHint = getStage01ControlHints(stage, bindings).find((h) => h.object === stage.winch);
  assert.equal(winchHint.player, explorer);
  assert.deepEqual(winchHint.binding, bindings[explorer.id]);
  moveAway(explorer, stage.winch);
  assert.ok(!hints(stage).some((h) => h.object === stage.winch));
  stage.interact(tech);
  placeAt(tech, stage.socketB);
  stage.interact(tech);
  stage.players.forEach((player) => moveAway(player, stage.chargePads[0]));
  const padHints = () => {
    stage.chargePads.forEach((pad) => pad.update(stage.players));
    return hints(stage)
      .filter((h) => stage.chargePads.includes(h.object))
      .map((h) => h.state);
  };
  placeAt(tech, stage.chargePads[1]);
  assert.deepEqual(padHints(), ['waiting'], 'alone on a pad there is nothing to press');
  stage.players.forEach((player, i) => placeAt(player, stage.chargePads[i]));
  assert.deepEqual(padHints(), [undefined, undefined]);
  stage.energyPuzzle.updateCharging(energyPuzzleConfig.chargeDuration, [
    { interactHeld: true },
    { interactHeld: true },
  ]);
  placeAt(explorer, stage.key);
  stage.interact(explorer);
  placeAt(explorer, stage.door);
  placeAt(tech, stage.door);
  assert.ok(hints(stage).some((h) => h.object === stage.door && h.player === explorer));
  stage.interact(explorer);
  assert.ok(hints(stage).some((h) => h.object === stage.door && h.player === tech));
  stage.updateExit([{ interactHeld: true }, { interactHeld: true }]);
  assert.deepEqual(hints(stage), []);
});
test('Mica unlock requires collecting the device and world hints reveal only on entering their range', () => {
  for (const role of [0, 1]) {
    const stage = makeStage(),
      player = stage.players[role];
    assert.equal(stage.requestHint(), stage01Config.hints.lockedMessage);
    assert.equal(stage.helpMarker.id, 'memory');
    moveAway(player, stage.hintDevice);
    stage.interact(player);
    assert.equal(stage.progress.hintUnlocked, false);
    placeAt(player, stage.hintDevice);
    assert.equal(stage.interact(player, true), stage.hintDevice);
    assert.equal(stage.progress.hintUnlocked, false, 'preview does not collect');
    stage.interact(player);
    assert.ok(stage.progress.hintUnlocked);
    stage.interact(player);
    assert.equal(stage.phase, 'SYMBOLS');
    assert.equal(stage.cell.state, 'CAGED');
    const beforeInvestigation = getStage01Communication(stage);
    placeAt(stage.players[0], stage.symbolPuzzle.clue);
    stage.interact(stage.players[0]);
    assert.notEqual(getStage01Communication(stage), beforeInvestigation);
    assert.equal(getStage01Communication(stage), getStage01Hint(stage).text);
    stage.requestHint();
    const marker = stage.helpMarker;
    stage.players.forEach((p) => moveAway(p, marker));
    stage.updateRequestedHint();
    assert.equal(stage.helpMarker, marker);
    assert.equal(stage.message, '');
    placeAt(player, marker);
    stage.updateRequestedHint();
    assert.equal(stage.helpMarker, null);
    assert.equal(stage.message, marker.text);
  }
});
