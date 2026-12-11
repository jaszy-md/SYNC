import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage2 } from '../src/stages/stage02/stage02.js';
import { GATE } from '../src/stages/stage02/stage02Layout.js';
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

const calm = (stage) => stage.maze.enemies.forEach((enemy) => (enemy.alive = false));

test('the new maze starts solvable', () => {
  const stage = inMaze();
  assert.equal(stage.maze.solvable(stage.players), true);
  run(stage, 3);
  assert.equal(stage.maze.result, null);
});

test('the maze needs both powers: Player 2 pushes two boulders, Player 1 crawls for the diamond', () => {
  const stage = inMaze();
  calm(stage);
  const [agile] = stage.players;
  const o1 = stage.maze.boulders.find((b) => b.c === 8);
  const o2 = stage.maze.boulders.find((b) => b.c === 13);
  // Player 1 cannot move the heavy boulder.
  walkTo(stage, AGILITY, o1.x - 16);
  run(stage, 1, (i) => (i === AGILITY ? { move: 1 } : {}));
  assert.equal(o1.c, 8);
  walkTo(stage, AGILITY, 2 * TILE + 20);
  for (const boulder of [o1, o2]) {
    walkTo(stage, STRENGTH, boulder.x - 16);
    run(stage, 1.2, (i) => (i === STRENGTH ? { move: 1 } : {}));
    assert.equal(boulder.r, 7);
  }
  walkTo(stage, STRENGTH, 12 * TILE);
  const [rune, back] = MAZE_RUNES;
  walkTo(stage, AGILITY, rune.x + rune.w / 2);
  press(stage, AGILITY);
  run(stage, 0.6);
  assert.equal(stage.maze.size.phase, 'small');
  walkTo(stage, AGILITY, 23 * TILE, 8);
  run(stage, 0.8);
  assert.equal(stage.maze.size.phase, 'normal');
  walkTo(stage, AGILITY, 27 * TILE + 14, 4);
  run(stage, 1.5);
  assert.equal(stage.maze.diamond.carrier, AGILITY);
  walkTo(stage, AGILITY, back.x + back.w / 2, 4);
  press(stage, AGILITY);
  run(stage, 0.6);
  walkTo(stage, AGILITY, 17 * TILE + 20, 8);
  run(stage, 0.8);
  assert.equal(agile.h, PLAYER_HEIGHT);
  walkTo(stage, AGILITY, MAZE_PORTAL.x + 20, 10);
  run(stage, 1);
  assert.equal(stage.section, 'crossing');
  assert.equal(stage.session.gems.green, true);
  assert.equal(stage.progress.secretPart2, true);
});

test('digging the diamond into the deep pocket traps the team: GAME OVER, back to the bridge', () => {
  const stage = inMaze();
  calm(stage);
  const agile = stage.players[AGILITY];
  stage.maze.tiles[7 * 30 + 27] = null;
  Object.assign(agile, { x: 27 * TILE + 6, y: 20 + 10 * TILE - agile.h, vy: 0 });
  run(stage, 2.5);
  assert.equal(stage.maze?.result, 'trapped');
  run(stage, 3);
  assert.equal(stage.section, 'crossing');
  assert.notEqual(stage.session.gems.green, true);
  assert.equal(stage.gate.door.state, 'open');
});

test('a beetle bite costs one health pip with a short invulnerable flicker, the last pip kills', () => {
  const stage = inMaze();
  const beetle = stage.maze.enemies[0];
  beetle.dir = 0;
  const health = stage.health[STRENGTH];
  const bite = () => {
    const strong = stage.players[STRENGTH];
    Object.assign(strong, { x: beetle.x, y: beetle.y + beetle.h - strong.h, vy: 0 });
    run(stage, 0.05);
  };
  bite();
  assert.equal(health.value, 3);
  assert.ok(health.invulnerable > 0);
  assert.equal(stage.maze.result, null);
  bite();
  assert.equal(health.value, 3, 'no second hit while flickering');
  for (let pip = 2; pip >= 0; pip--) {
    health.invulnerable = 0;
    bite();
    assert.equal(health.value, pip);
  }
  assert.equal(stage.maze.result, 'dead');
});

test('jumping on a beetle knocks it out without losing health', () => {
  const stage = inMaze();
  const beetle = stage.maze.enemies[0];
  // The open cave above this beetle's tunnel leaves room to jump on it.
  Object.assign(beetle, { x: 10 * TILE + 5, dir: 0 });
  const strong = stage.players[STRENGTH];
  Object.assign(strong, { x: beetle.x, y: beetle.y - strong.h - 30, vy: 200, grounded: false });
  run(stage, 0.3);
  assert.equal(beetle.alive, false);
  assert.equal(stage.health[STRENGTH].value, 4);
  assert.equal(stage.maze.result, null);
});

test('a falling boulder costs one health pip and never traps the player inside it', () => {
  const stage = inMaze();
  const boulder = stage.maze.boulders.find((b) => b.c === 11 && b.r === 3);
  stage.maze.enemies.forEach((enemy) => (enemy.alive = false));
  stage.maze.tiles[4 * 30 + 11] = null;
  const strong = stage.players[STRENGTH];
  Object.assign(strong, { x: 11 * TILE + 4, y: 20 + 7 * TILE - strong.h });
  run(stage, 1);
  assert.equal(stage.health[STRENGTH].value, 3);
  assert.equal(stage.maze.result, null);
  const rock = { x: boulder.x, y: boulder.y, w: TILE, h: TILE };
  const p = stage.players[STRENGTH];
  assert.ok(rock.y + rock.h <= p.y + 1, 'boulder rests above the player');
  walkTo(stage, STRENGTH, 9.5 * TILE, 2);
  run(stage, 1.5);
  assert.equal(boulder.r, 6, 'boulder falls once the player steps away');
  assert.equal(stage.health[STRENGTH].value, 3);
});

test('beetles are crushed by falling boulders', () => {
  const other = inMaze();
  const hazard = other.maze.boulders.find((b) => b.c === 11 && b.r === 3);
  const target = other.maze.enemies[0];
  other.maze.tiles[4 * 30 + 11] = null;
  Object.assign(target, { x: 11 * TILE + 5, dir: 0 });
  run(other, 1.2);
  assert.equal(target.alive, false);
  assert.ok(hazard.r > 3);
});

test('dev skip points jump straight to the bridge, gate, open portal or maze', () => {
  const expected = {
    bridge: 'crossing',
    gate: 'gate',
    portal: 'gate',
    maze: 'maze',
    diamond: 'crossing',
  };
  for (const [at, section] of Object.entries(expected)) {
    const stage = new Stage2(CHARACTERS.slice(0, 2));
    stage.devSkip(at);
    assert.equal(stage.section, section, at);
    assert.equal(stage.powers.granted, true);
    if (at === 'portal') assert.equal(stage.gate.door.state, 'open');
    if (at === 'gate') assert.equal(stage.gate.door.state, 'locked');
    assert.equal(stage.plank.state, 'consumed');
    assert.equal(stage.session.gems.green, at === 'diamond');
  }
});

test('after the secret task a chasm creature spits the player back onto the near bank', () => {
  const stage = new Stage2(CHARACTERS.slice(0, 2));
  stage.devSkip('diamond');
  const p = stage.players[AGILITY];
  Object.assign(p, { x: 940, y: 560, vy: 300, grounded: false });
  run(stage, 3);
  assert.equal(stage.section, 'crossing');
  assert.equal(stage.chasm.fallen[AGILITY], false);
  assert.equal(stage.chasm.spit[AGILITY], null);
  const feet = stage.players[AGILITY].y + stage.players[AGILITY].h;
  assert.ok(Math.abs(feet - 483) <= 2, `landed on the bank (feet ${feet})`);
  assert.ok(
    [stage.talk, ...stage.talkQueue].some(
      (l) => l?.text === 'We hebben de secret task al gehaald!',
    ),
  );
});
