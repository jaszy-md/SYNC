import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage2 } from '../src/stages/stage02/stage02.js';
import { GATE, LAND, WORLD } from '../src/stages/stage02/stage02Layout.js';
import { AGILITY, STRENGTH } from '../src/stages/stage02/powers/ancientEnergy.js';
import { MAZE_PORTAL, MAZE_RUNES, TILE } from '../src/stages/stage02/maze/diamondMaze.js';
import { PLAYER_HEIGHT } from '../src/entities/player/playerConfig.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { idle } from '../test-support/stage.js';

const STEP = 1 / 120;
const run = (stage, seconds, inputFor = () => ({})) => {
  for (let t = 0; t < seconds; t += STEP) {
    stage.opening?.update(99);
    stage.update(
      STEP,
      stage.players.map((_, id) => ({ ...idle(), ...inputFor(id) })),
    );
  }
};
const walkTo = (stage, id, x, seconds = 6) => {
  const section = stage.section;
  for (let t = 0; t < seconds && stage.section === section; t += STEP) {
    const p = stage.players[id];
    const dx = x - (p.x + p.w / 2);
    if (Math.abs(dx) < 3) break;
    run(stage, STEP, (i) => (i === id ? { move: Math.sign(dx) } : {}));
  }
};
const press = (stage, id) => run(stage, STEP, (i) => (i === id ? { interact: true } : {}));

function openGate() {
  const stage = new Stage2(CHARACTERS.slice(0, 2));
  stage.enterGate();
  stage.opening.update(99);
  const gate = stage.gate;
  gate.block.progress = 1;
  Object.assign(gate.door, { state: 'open', progress: 1 });
  gate.openedAt = 0;
  return stage;
}

function inMaze() {
  const stage = openGate();
  stage.enterMaze();
  stage.opening.update(99);
  run(stage, 0.2);
  return stage;
}

test('both players step through the gate portal into the maze', () => {
  const stage = openGate();
  for (const p of stage.players)
    Object.assign(p, { x: GATE.door.x + 30, y: GATE.foundation.y - p.h, grounded: true });
  run(stage, 0.1);
  press(stage, AGILITY);
  assert.equal(stage.section, 'gate');
  press(stage, STRENGTH);
  run(stage, 0.1);
  assert.equal(stage.section, 'maze');
});

test('the maze needs both: Player 2 pushes the boulder, Player 1 crawls for the diamond', () => {
  const stage = inMaze();
  const [agile, strong] = stage.players;
  const [boulder] = stage.maze.boulders.filter((b) => b.r === 9);
  // Dig through the dirt wall, then Player 1 cannot move the heavy boulder.
  walkTo(stage, AGILITY, boulder.x - 20);
  run(stage, 1, (i) => (i === AGILITY ? { move: 1 } : {}));
  assert.equal(boulder.c, 13);
  walkTo(stage, AGILITY, 160);
  walkTo(stage, STRENGTH, boulder.x - 20);
  run(stage, 1.5, (i) => (i === STRENGTH ? { move: 1 } : {}));
  assert.equal(boulder.c, 14);
  assert.equal(boulder.r, 10);
  // Player 2 cannot crawl through the narrow passage, even crouched.
  walkTo(stage, STRENGTH, 19 * TILE - 30);
  run(stage, 1.5, (i) => (i === STRENGTH ? { move: 1, crouch: true } : {}));
  assert.ok(strong.x + strong.w <= 19 * TILE + 0.01);
  walkTo(stage, STRENGTH, 15 * TILE + 20);
  // Player 1 shrinks, crawls, grows, digs and picks up the falling diamond.
  const [rune, back] = MAZE_RUNES;
  walkTo(stage, AGILITY, rune.x + rune.w / 2);
  press(stage, AGILITY);
  run(stage, 0.6);
  assert.equal(stage.maze.size.phase, 'small');
  walkTo(stage, AGILITY, 25 * TILE, 8);
  run(stage, 0.8);
  assert.equal(stage.maze.size.phase, 'normal');
  walkTo(stage, AGILITY, back.x + back.w / 2, 4);
  run(stage, 1.5);
  assert.equal(stage.maze.diamond.carrier, AGILITY);
  press(stage, AGILITY);
  run(stage, 0.6);
  walkTo(stage, AGILITY, 18 * TILE, 8);
  run(stage, 0.8);
  assert.equal(agile.h, PLAYER_HEIGHT);
  walkTo(stage, AGILITY, MAZE_PORTAL.x + 20, 10);
  assert.equal(
    stage.session.gems.green,
    true,
    String(stage.talkQueue.map((l) => l.text)) + stage.talk?.text,
  );
  run(stage, 1);
  assert.equal(stage.section, 'crossing');
  assert.equal(stage.session.gems.green, true);
  assert.ok(stage.players[0].x > LAND.nearBank.x && stage.players[0].x < WORLD.width);
});

test('a falling boulder crushes a player; both return to the bridge without the diamond', () => {
  const stage = inMaze();
  const hazard = stage.maze.boulders.find((b) => b.r === 6);
  const strong = stage.players[STRENGTH];
  const tile = stage.maze.tile(hazard.c, 7);
  assert.equal(tile, 'dirt');
  stage.maze.tiles[7 * 30 + hazard.c] = null;
  Object.assign(strong, { x: hazard.x + 6, y: 20 + 10 * TILE - strong.h, grounded: true });
  run(stage, 2);
  assert.equal(stage.section, 'crossing');
  assert.notEqual(stage.session.gems.green, true);
  assert.equal(stage.gate.door.state, 'open');
});
