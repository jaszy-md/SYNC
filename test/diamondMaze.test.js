import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage2 } from '../src/stages/stage02/stage02.js';
import { GATE } from '../src/stages/stage02/stage02Layout.js';
import { AGILITY, STRENGTH } from '../src/stages/stage02/powers/ancientEnergy.js';
import { MAZE_EXIT, TILE } from '../src/stages/stage02/maze/diamondMaze.js';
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

test('the maze starts escapable and nothing happens while the team stands still', () => {
  const stage = inMaze();
  assert.equal(stage.maze.canEscape(stage.players), true);
  run(stage, 3);
  assert.equal(stage.maze.result, null);
});

// A simple bot: walk to a column, jump when blocked, optionally crouch to dig down.
function go(stage, id, col, seconds = 10) {
  let lastX = null,
    stuck = 0;
  for (let t = 0; t < seconds; t += STEP) {
    if (stage.section !== 'maze' || stage.maze.exited.has(id)) return;
    const p = stage.players[id];
    const dx = col * TILE + TILE / 2 - (p.x + p.w / 2);
    if (Math.abs(dx) < 3 && p.grounded) return;
    stuck = lastX !== null && Math.abs(p.x - lastX) < 0.01 && p.grounded ? stuck + 1 : 0;
    lastX = p.x;
    run(stage, STEP, (i) =>
      i === id ? { move: Math.abs(dx) < 3 ? 0 : Math.sign(dx), jump: stuck > 3 } : {},
    );
  }
}
const digDown = (stage, id) => {
  run(stage, 2.5, (i) => (i === id ? { crouch: true } : {}));
  run(stage, 1);
};
const jumpUp = (stage, id) => {
  run(stage, 0.3, (i) => (i === id ? { jump: true } : {}));
  run(stage, 0.4);
};
// Coins on the way down from the spawn, which every route picks up.
const passTop = (maze) => {
  maze.coins.filter((coin) => coin.y < 20 + 4 * TILE).forEach((coin) => (coin.taken = true));
  maze.buriedCoins.delete(5 * 30 + 16);
  maze.coinsFound = 2;
};
const sandCells = (maze) => maze.tiles.filter((kind) => kind === 'sand').length;

test('full route: push the boulder, collect every coin, pour the sand, take the key and drop out', () => {
  const stage = inMaze();
  calm(stage);
  const { maze } = stage;
  const lines = new Set();
  const say = stage.say.bind(stage);
  stage.say = (index, text, options) => (lines.add(text), say(index, text, options));
  const sand = sandCells(maze);
  go(stage, STRENGTH, 16);
  digDown(stage, STRENGTH);
  go(stage, AGILITY, 16);
  digDown(stage, AGILITY);
  // Player 1 cannot move the heavy boulder blocking the corridor; Player 2 pushes it into its hole.
  const boulder = maze.boulders.find((b) => b.r === 7);
  run(stage, 0.6, (i) => (i === AGILITY ? { move: -1 } : {}));
  assert.equal(boulder.c, 14);
  for (let k = 0; k < 5 && boulder.r === 7; k++) {
    go(stage, STRENGTH, boulder.c + 1);
    run(stage, 0.5, (i) => (i === STRENGTH ? { move: -1 } : {}));
  }
  run(stage, 1);
  assert.equal(boulder.r, 9, 'boulder dropped into its hole');
  go(stage, AGILITY, 12);
  // Player 1 shrinks, crawls to the far room, jumps for its coin and takes the diamond.
  go(stage, AGILITY, 22);
  press(stage, AGILITY);
  run(stage, 0.8);
  go(stage, AGILITY, 26);
  run(stage, 0.8);
  jumpUp(stage, AGILITY);
  assert.equal(maze.coinsFound, maze.coinsTotal - 1, 'only the coin past the sand pit is left');
  assert.equal(maze.key.hidden, true);
  go(stage, AGILITY, 28);
  run(stage, 1.5);
  assert.equal(maze.diamond.carrier, AGILITY);
  go(stage, AGILITY, 27);
  go(stage, AGILITY, 25);
  press(stage, AGILITY);
  run(stage, 0.8);
  go(stage, AGILITY, 21);
  run(stage, 1);
  // Digging the plug pours the sand into the pit.
  go(stage, AGILITY, 8);
  go(stage, AGILITY, 7);
  jumpUp(stage, AGILITY);
  go(stage, AGILITY, 9);
  run(stage, 3);
  assert.equal(maze.tile(5, 9), 'sand');
  assert.equal(maze.tile(6, 8), 'sand');
  assert.ok(sandCells(maze) > sand - 6, 'most of the sand poured instead of being dug away');
  go(stage, AGILITY, 3, 12);
  assert.equal(maze.coinsFound, maze.coinsTotal);
  assert.equal(maze.key.hidden, false, 'the last coin reveals the key');
  go(stage, AGILITY, 2);
  run(stage, 0.3);
  assert.equal(maze.key.carrier, AGILITY);
  go(stage, STRENGTH, 2, 14);
  digDown(stage, AGILITY);
  assert.equal(maze.locked, true);
  go(stage, AGILITY, 4);
  run(stage, 0.5);
  assert.equal(maze.locked, true, 'standing on the grate with the key is not enough');
  assert.equal(maze.hintTarget(stage.players[AGILITY]), MAZE_EXIT);
  press(stage, AGILITY);
  run(stage, 0.5);
  assert.equal(maze.locked, false, 'the key opens the grate with interact');
  digDown(stage, STRENGTH);
  go(stage, STRENGTH, 5);
  run(stage, 2);
  assert.equal(stage.section, 'crossing');
  assert.equal(stage.session.gems.green, true);
  assert.equal(stage.progress.secretPart2, true);
  assert.ok(![...lines].some((text) => /diamant/i.test(text)), 'no bubble mentions the diamond');
});

test('leaving without the diamond returns to the bridge, and the chasm leads back in', () => {
  const stage = inMaze();
  calm(stage);
  stage.maze.unlock(stage);
  for (const p of stage.players)
    Object.assign(p, { x: MAZE_EXIT.x + 6, y: MAZE_EXIT.y - p.h, vy: 0 });
  run(stage, 1);
  assert.equal(stage.maze.result, 'left');
  run(stage, 1.5);
  assert.equal(stage.section, 'crossing');
  assert.notEqual(stage.session.gems.green, true);
  assert.equal(stage.progress.secretPart2, false);
  for (const p of stage.players) Object.assign(p, { x: 940, y: 560, vy: 300, grounded: false });
  run(stage, 1);
  assert.equal(stage.section, 'gate');
});

test('dropping into the exit chamber before the key is found is a real dead end: GAME OVER', () => {
  const stage = inMaze();
  calm(stage);
  for (const p of stage.players)
    Object.assign(p, { x: 2 * TILE + 6 + p.id * 40, y: 20 + 15 * TILE - p.h, vy: 0 });
  run(stage, 2.5);
  assert.equal(stage.maze.result, null, 'no GAME OVER before the team was stuck for a while');
  run(stage, 1.5);
  assert.equal(stage.maze?.result, 'trapped');
  run(stage, 3);
  assert.equal(stage.section, 'crossing');
  assert.notEqual(stage.session.gems.green, true);
});

test('the sand pit counts as crossable before the sand is released (no false GAME OVER)', () => {
  const stage = inMaze();
  calm(stage);
  const { maze } = stage;
  maze.boulders.find((b) => b.r === 7).r = 9;
  passTop(maze);
  for (const p of stage.players)
    Object.assign(p, { x: 9.5 * TILE + p.id * 30, y: 20 + 8 * TILE - p.h, vy: 0 });
  maze.tiles[6 * 30 + 9] =
    maze.tiles[7 * 30 + 9] =
    maze.tiles[6 * 30 + 8] =
    maze.tiles[7 * 30 + 8] =
      null;
  assert.equal(maze.canEscape(stage.players), true);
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
  // The high hall around this beetle leaves room to jump on it.
  Object.assign(beetle, { x: 14 * TILE + 5, dir: 0 });
  const strong = stage.players[STRENGTH];
  Object.assign(strong, { x: beetle.x, y: beetle.y - strong.h - 30, vy: 200, grounded: false });
  run(stage, 0.3);
  assert.equal(beetle.alive, false);
  assert.equal(stage.health[STRENGTH].value, 4);
  assert.equal(stage.maze.result, null);
});

test('a falling boulder costs one health pip and never traps the player inside it', () => {
  const stage = inMaze();
  calm(stage);
  const { maze } = stage;
  const boulder = maze.boulders.find((b) => b.c === 28);
  maze.tiles[5 * 30 + 28] = maze.tiles[6 * 30 + 28] = null;
  maze.diamond.carrier = AGILITY;
  const strong = stage.players[STRENGTH];
  Object.assign(strong, { x: 28 * TILE + 6, y: 20 + 8 * TILE - strong.h, vy: 0 });
  run(stage, 1);
  assert.equal(stage.health[STRENGTH].value, 3);
  assert.equal(maze.result, null);
  assert.ok(boulder.y + TILE <= strong.y + 1, 'boulder rests above the player');
  walkTo(stage, STRENGTH, 26.5 * TILE, 2);
  run(stage, 1.5);
  assert.equal(boulder.r, 7, 'boulder falls once the player steps away');
  assert.equal(stage.health[STRENGTH].value, 3);
});

test('beetles are crushed by falling boulders', () => {
  const stage = inMaze();
  const { maze } = stage;
  const hazard = maze.boulders.find((b) => b.c === 28);
  const target = maze.enemies.find((e) => e.y < 20 + 4 * TILE);
  maze.tiles[5 * 30 + 28] = maze.tiles[6 * 30 + 28] = null;
  maze.diamond.carrier = AGILITY;
  Object.assign(target, { x: 28 * TILE + 5, y: 20 + 8 * TILE - target.h, dir: 0 });
  run(stage, 1.2);
  assert.equal(target.alive, false);
  assert.ok(hazard.r > 4);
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

test('standing on the edge of a hole is not mistaken for being stuck in it', () => {
  const stage = inMaze();
  calm(stage);
  const { maze } = stage;
  maze.boulders.find((b) => b.r === 7).r = 9;
  passTop(maze);
  const strong = stage.players[STRENGTH];
  // Player 2 waits on the rock edge of the open hole in column 11.
  Object.assign(strong, { x: 11 * TILE - 20, y: 20 + 8 * TILE - strong.h, vy: 0 });
  Object.assign(stage.players[AGILITY], { x: 13 * TILE, y: 20 + 8 * TILE - 56, vy: 0 });
  assert.equal(maze.canEscape(stage.players), true);
});

test('coins along the route count up and both players can hold interact to leave', () => {
  const stage = inMaze();
  calm(stage);
  const { maze } = stage;
  assert.equal(maze.coinsTotal, 6);
  go(stage, AGILITY, 15);
  assert.equal(maze.coinsFound, 1, 'the loose coin in the top corridor is picked up');
  run(stage, 3.2, () => ({ interactHeld: true }));
  run(stage, 1.5);
  assert.equal(stage.section, 'crossing');
  assert.notEqual(stage.session.gems.green, true);
});

test('returning with the diamond flies it into the panel and shows the part 2 banner, no bubble', () => {
  const stage = inMaze();
  stage.energy.state = 'done';
  stage.maze.diamond.carrier = AGILITY;
  stage.maze.result = 'won';
  run(stage, 1);
  assert.equal(stage.section, 'crossing');
  assert.equal(stage.progress.secretPart2, true);
  assert.ok(stage.secretBannerAt !== undefined);
  assert.equal(stage.talk, null);
  assert.equal(stage.talkQueue.length, 0);
  run(stage, 1.5);
  assert.equal(stage.gemFlight, null);
  assert.equal(stage.session.gems.green, true);
});
