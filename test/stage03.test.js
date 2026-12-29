import { moveBody } from '../src/core/physics/movement.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage3WithTestBeams as Stage3 } from '../test-support/stage3WithTestBeams.js';
import { StageManager } from '../src/core/stageManager.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import {
  ENTRANCE as E,
  WORLD,
  INTERIOR,
  CROWN,
  LEVELS,
  PLATFORMS,
  FLOORS,
  outerHalfWidth,
  leftWall,
  rightWall,
  resolvePyramidWalls,
  foundationSolids,
} from '../src/stages/stage03/foundationLayout.js';
import { EgyptPuzzlePanel } from '../src/stages/stage03/egyptPuzzlePanel.js';
import { getStageBriefing } from '../src/ui/stageBriefings.js';
import { egyptIntroView } from '../src/ui/screens/egyptIntroScreen.js';
import { stand, tick, held, DT } from '../test-support/stage3Pilot.js';
const make = () => new Stage3(CHARACTERS.slice(0, 2));

test('Stage 03 retains selected characters, shared diamonds, crew intro and existing skills page', () => {
  const m = new StageManager(),
    two = m.load(2, CHARACTERS.slice(2, 4));
  two.session.gems.blue = true;
  two.session.gems.green = true;
  const s = m.load(3, CHARACTERS.slice(2, 4));
  assert.equal(s.session, two.session);
  assert.equal(s.players[0].character, CHARACTERS[2]);
  assert.deepEqual(
    getStageBriefing(3).players.map((p) => p.role),
    ['Ancient Knowledge', 'Mechanical Strength'],
  );
  assert.match(egyptIntroView(), /sheet jungle-intro egypt-intro/);
  assert.match(egyptIntroView(), /start-stage-3/);
});
test('foundation instantiates no regular puzzle, secret, collectible, weapon, trap or exit', () => {
  const s = make();
  for (const key of ['solar', 'counterweight', 'secret', 'staff', 'floors', 'chamber'])
    assert.equal(s[key], undefined);
  tick(s, 8);
  assert.deepEqual(s.taskTimes, {});
  assert.equal(s.secretAt, undefined);
  assert.equal(s.weaponOwner, null);
  assert.equal(s.complete, false);
  assert.equal(s.destination, null);
  assert.equal(s.session.gems.gold, false);
});
test('the entrance requires the glyph before the wheel can gradually raise the physical gate', () => {
  const s = make();
  stand(s, 1, E.wheel.x, WORLD.ground);
  tick(s, 4, () => [{}, held()]);
  assert.equal(s.entrance.progress, 0);
  s.startAutoplay();
  for (let i = 0; i < 120 * 40 && s.entrance.progress < 0.2; i++) s.update(DT, []);
  s.stopAutoplay();
  assert.equal(s.entrance.glyph.solved, true);
  assert.ok(s.entrance.progress > 0 && s.entrance.progress < 0.5);
  const partial = s.entrance.progress;
  tick(s, 0.5);
  assert.equal(s.entrance.progress, partial);
  tick(s, 4, () => [{}, held()]);
  assert.equal(s.entrance.done, true);
  assert.deepEqual(Object.keys(s.taskTimes), ['1'], 'the entrance is Task 1');
  assert.equal(s.taskBanner.title, 'TASK 01');
  assert.equal(foundationSolids(s.entrance).at(-1).x, E.exteriorLimit);
  assert.ok(foundationSolids(s.entrance).some((r) => r === E.roof));
});

test('wrong location, swapped roles or a respawning helper cannot operate the entrance', () => {
  const s = make();
  stand(s, 0, E.wheel.x, WORLD.ground);
  stand(s, 1, E.lever.x, WORLD.ground);
  tick(s, 2, () => [held(), held()]);
  assert.equal(s.entrance.progress, 0);
  stand(s, 0, E.lever.x, WORLD.ground);
  stand(s, 1, E.wheel.x, WORLD.ground);
  s.hurt(1);
  tick(s, 0.2, () => [held(), held()]);
  assert.equal(s.entrance.progress, 0);
});
test('the back-wall door requires interaction while the relief to its right remains reachable', () => {
  const s = make();
  stand(s, 0, E.gate.x + 5, WORLD.ground);
  tick(s, 1, () => [{ move: 1 }, {}]);
  assert.ok(s.players[0].x > E.gate.x + E.gate.w);
  assert.equal(s.scene, 'exterior');
  assert.equal(s.doorTransition, null);
  s.entrance.progress = 1;
  s.entrance.done = true;
  tick(s, 0.2, () => [{ move: 1 }, {}]);
  assert.equal(s.scene, 'exterior');
  assert.equal(s.doorTransition, null);
  stand(s, 0, E.gate.x + 5, WORLD.ground);
  assert.equal(s.atDoor(s.players[0]), true);
});

test('full-height floors keep broad playable rooms while the pyramid tapers to a tip above the view', () => {
  for (let i = 1; i < LEVELS.length; i++) assert.equal(LEVELS[i - 1] - LEVELS[i], 660);
  assert.equal(INTERIOR.floorHeight, 660);
  const widths = LEVELS.map((y) => rightWall(y) - leftWall(y));
  assert.equal(widths[0], 1176);
  assert.equal(widths[1], widths[0]);
  assert.equal(widths[2], widths[0]);
  assert.equal(widths[3], widths[0]);
  assert.ok(widths.at(-1) > 480 && widths.at(-1) < 500);
  assert.ok(CROWN.tip < LEVELS.at(-1));
  assert.equal(leftWall(CROWN.tip), INTERIOR.center);
  assert.equal(rightWall(CROWN.tip), INTERIOR.center);
  for (const beam of PLATFORMS) {
    assert.ok(beam.x >= leftWall(beam.y - 56) + 15);
    assert.ok(beam.x + beam.w <= rightWall(beam.y - 56) - 15);
  }
  assert.equal(PLATFORMS.length, 40);
  assert.ok(PLATFORMS.every((p) => !p.surfaceY && p.h === 10));
});
test('floating beams have predictable top, underside and side collisions', () => {
  const s = make(),
    beam = PLATFORMS[0];
  s.devSkip('lower');
  stand(s, 0, beam.x + 40, beam.y - 30);
  tick(s, 0.4);
  assert.equal(s.players[0].y + s.players[0].h, beam.y);
  tick(s, 1);
  assert.equal(s.players[0].y + s.players[0].h, beam.y);
  const under = {
    x: beam.x + 40,
    y: beam.y + beam.h + 1,
    w: 28,
    h: 56,
    vx: 0,
    vy: -500,
    grounded: false,
  };
  moveBody(under, DT, [beam]);
  assert.equal(under.y, beam.y + beam.h);
  assert.equal(under.vy, 0);
  const side = { x: beam.x - 30, y: beam.y - 20, w: 28, h: 56, vx: 500, vy: 0, grounded: false };
  moveBody(side, DT, [beam]);
  assert.equal(side.x + side.w, beam.x);
});

test('sloping wall collision corrects horizontal movement without teleporting between floors', () => {
  const p = { x: 700, y: 1700, w: 28, h: 56, vx: -240 };
  const y = p.y;
  resolvePyramidWalls(p);
  assert.equal(p.x, leftWall(y) + 8);
  assert.equal(p.y, y);
  assert.equal(p.vx, 0);
  p.x = 2500;
  p.vx = 240;
  resolvePyramidWalls(p);
  assert.equal(p.x + p.w, rightWall(y) - 8);
  assert.equal(p.vx, 0);
});
test('walking off a beam falls normally even when the partner is far below', () => {
  const s = make();
  s.devSkip('upper');
  stand(s, 1, 950, WORLD.ground);
  const y = s.players[0].y;
  tick(s, 1.3, () => [{ move: 1 }, {}]);
  assert.ok(s.players[0].y > y + 50);
  assert.equal(s.health[0].value, 4);
  assert.equal(s.respawns[0], null);
  assert.equal(s.camera.scale, 1);
});

test('camera follows up and down at fixed character size; distant falls get an edge indicator', () => {
  const s = make(),
    outsideY = s.camera.y;
  s.devSkip('upper');
  assert.ok(s.camera.y < outsideY);
  assert.equal(s.camera.scale, 1);
  for (const p of s.players) {
    const q = s.camera.point(p);
    assert.equal(q.h, p.h);
    assert.ok(q.x >= 0 && q.x + q.w <= 1200);
    assert.ok(q.y >= 0 && q.y + q.h <= 660);
  }
  const highY = s.camera.y;
  stand(s, 0, 900, WORLD.ground);
  for (let i = 0; i < 120; i++) s.camera.update(DT, s.players);
  assert.equal(s.camera.scale, 1);
  assert.ok(s.camera.edgeHints(s.players).some((h) => h.id === 1));
  stand(s, 1, 945, WORLD.ground);
  for (let i = 0; i < 360; i++) s.camera.update(DT, s.players);
  assert.ok(s.camera.y > highY);
  assert.equal(s.camera.edgeHints(s.players).length, 0);
  const c = s.camera,
    b = c.bounds;
  assert.ok(c.x - 600 >= 0);
  assert.ok(c.x + 600 <= b.width);
  assert.ok(c.y - 330 >= b.top);
  assert.ok(c.y + 330 <= b.bottom);
});

test('local damage costs one heart, grants immunity and exhaustion preserves session and characters', () => {
  const s = make();
  s.session.gems.blue = true;
  s.session.gems.green = true;
  s.session.gems.gold = true;
  s.hurt(0);
  assert.equal(s.health[0].value, 3);
  s.hurt(0);
  assert.equal(s.health[0].value, 3);
  assert.ok(s.respawns[0].active);
  tick(s, 2.1);
  s.health[0].value = 1;
  s.hurt(0);
  assert.ok(s.opening.active);
  assert.deepEqual(s.session.gems, { blue: true, green: true, gold: true });
  assert.equal(s.players[0].character, CHARACTERS[0]);
  assert.equal(s.entrance.progress, 0);
  assert.equal(s.panel, null);
  assert.equal(s.inside[0], false);
});
test('future task banner and diamond reward hooks remain available but are never called by the foundation', () => {
  const s = make();
  s.taskCompleted(1);
  assert.equal(s.taskTimes[1], 0);
  s.collectDiamond({ x: 900, y: 2500 });
  assert.equal(s.session.gems.gold, true);
  assert.ok(s.gemFlight);
  tick(s, 2);
  assert.equal(s.gemFlight, null);
});
test('reusable Egyptian puzzle panels still accept decoded, separately rotated placements in all modes', () => {
  for (const mode of ['mechanism', 'altar', 'diamonds']) {
    let solved = 0;
    const q = new EgyptPuzzlePanel(mode, () => solved++),
      fixture = { time: 0, solar: {} };
    for (let i = 0; i < 3; i++) {
      if (i) {
        q.update(DT, fixture, [{ move: 1 }, {}]);
        q.update(DT, fixture, [{}, {}]);
      }
      q.update(DT, fixture, [{ interact: true }, {}]);
      const p = q.parts[i],
        slot = q.slots.find((t) => t.kind === i);
      q.pointerDown(p);
      q.update(DT, fixture, [{}, {}]);
      for (let j = 0; j < slot.angle; j++)
        q.update(DT, fixture, [{}, { crafting: { cancel: true } }]);
      q.pointerDown(slot);
      q.update(DT, fixture, [{}, {}]);
      assert.equal(p.placed, true);
    }
    assert.equal(solved, 1);
    assert.equal(q.solved, true);
  }
  assert.equal(FLOORS.length, LEVELS.length);
});

test('Egyptian stone grants each configured power once with the shared beam timing and releases controls', () => {
  const s = make();
  stand(s, 0, 320, WORLD.ground);
  stand(s, 1, 385, WORLD.ground);
  s.update(DT, [{}, {}]);
  assert.equal(s.energy.state, 'channel');
  assert.equal(s.powers.granted, false);
  const start = s.players[0].x;
  tick(s, 1.5, () => [{ move: 1 }, {}]);
  assert.ok(s.players[0].x > start + 200, 'players walk on while the energy flows');
  assert.equal(s.energy.state, 'channel');
  assert.equal(s.powers.granted, false);
  tick(s, 0.6);
  assert.equal(s.powers.granted, true);
  assert.equal(s.players[0].egyptPower, 'ancient-knowledge');
  assert.equal(s.players[1].egyptPower, 'mechanical-strength');
  assert.equal(s.players[0].abilities.jumpSpeed, 500);
  tick(s, 6);
  assert.equal(s.energy.state, 'done');
  const x = s.players[0].x;
  s.update(DT, [{ move: 1 }, {}]);
  assert.ok(s.players[0].x > x);
  const power = s.players[0].egyptPower;
  s.hurt(0);
  tick(s, 2.1);
  assert.equal(s.energy.state, 'done');
  assert.equal(s.players[0].egyptPower, power);
});
test('stone fallback prevents missed abilities and power descriptors survive a reset without changing characters', () => {
  const defs = [
    { id: 'future-knowledge', role: 'Reader', symbol: 'eye', color: '#5fdcff', receptionLine: 'A' },
    {
      id: 'future-strength',
      role: 'Carrier',
      symbol: 'ankh',
      color: '#ffb347',
      receptionLine: 'B',
    },
  ];
  const s = new Stage3(CHARACTERS.slice(0, 2), undefined, undefined, { powerDefinitions: defs });
  tick(s, 5.1);
  assert.equal(s.powers.granted, true);
  assert.equal(s.players[0].egyptPower, defs[0].id);
  s.reset();
  assert.equal(s.powers.definitions, defs);
  assert.equal(s.powers.granted, false);
  assert.equal(s.players[0].character, CHARACTERS[0]);
});

test('a single interaction opens the passage when both players stand in front of the door', () => {
  const s = make();
  s.powers.granted = true;
  s.energy.state = 'done';
  s.entrance.progress = 1;
  s.entrance.done = true;
  stand(s, 0, 700, WORLD.ground);
  stand(s, 1, 730, WORLD.ground);
  s.update(DT, [{ interact: true }, {}]);
  assert.equal(s.doorTransition, null, 'interacting to the left of the door does nothing');
  stand(s, 0, E.gate.x + 7, WORLD.ground);
  s.update(DT, [{ interact: true }, {}]);
  assert.equal(s.doorTransition, null, 'the partner must also be at the door');
  stand(s, 1, E.gate.x + 51, WORLD.ground);
  s.update(DT, [{}, { interact: true }]);
  assert.equal(s.doorTransition.phase, 'darken');
  const outside = s.players.map((p) => [p.x, p.y]);
  tick(s, 0.3);
  assert.equal(s.scene, 'exterior');
  assert.deepEqual(
    s.players.map((p) => [p.x, p.y]),
    outside,
  );
  tick(s, 0.1);
  assert.equal(s.doorTransition.phase, 'covered');
  assert.equal(s.scene, 'interior');
  assert.equal(s.camera.scale, 1);
  assert.ok(s.players.every((p) => p.y + p.h === WORLD.ground));
  assert.ok(Math.abs(s.players[0].x - s.players[1].x) >= 36);
  const inside = s.players.map((p) => [p.x, p.y]);
  tick(s, 0.6);
  assert.equal(s.doorTransition.phase, 'reveal');
  assert.deepEqual(
    s.players.map((p) => [p.x, p.y]),
    inside,
  );
  tick(s, 0.8);
  assert.equal(s.doorTransition, null);
  assert.deepEqual(s.taskTimes, {});
});
test('the exit also requires interaction and preserves powers and diamonds', () => {
  const s = make();
  s.devSkip('lower');
  s.session.gems.blue = true;
  tick(s, 2, () => [{ move: -1 }, { move: -1 }]);
  assert.equal(s.scene, 'interior');
  assert.equal(s.doorTransition, null);
  stand(s, 0, 765, WORLD.ground);
  stand(s, 1, 801, WORLD.ground);
  s.update(DT, [{ interact: true }, { interact: true }]);
  tick(s, 2);
  assert.equal(s.scene, 'exterior');
  assert.equal(s.powers.granted, true);
  assert.equal(s.session.gems.blue, true);
  assert.equal(s.camera.scale, 1);
});

test('interior camera scrolls vertically, keeps horizontal framing fixed and never filters controls', () => {
  const s = make();
  s.devSkip('upper');
  const x = s.camera.x,
    high = s.camera.y;
  stand(s, 1, 950, WORLD.ground);
  tick(s, 1, () => [{ move: 1 }, {}]);
  assert.ok(s.players[0].x > PLATFORMS.at(-1).x + 30);
  assert.equal(s.camera.focus, 0);
  assert.equal(s.camera.x, x);
  assert.equal(s.camera.scale, 1);
  tick(s, 3, () => [{ move: 1 }, {}]);
  assert.ok(s.camera.y > high);
  assert.equal(s.camera.x, INTERIOR.center);
});

test('falling inside never lands on the invisible raised entrance block or exterior roof', () => {
  const s = make();
  s.devSkip('lower');
  assert.ok(!s.solids.some((r) => r.y === E.gate.y - (E.gate.h + 18)));
  assert.ok(!s.solids.includes(E.roof));
  for (const x of [772, 840, 910, 1300]) {
    stand(s, 0, x, 2200);
    s.players[0].grounded = false;
    for (let i = 0; i < 120 * 3; i++) {
      s.update(DT, [{}, {}]);
      const p = s.players[0];
      if (p.grounded)
        assert.ok(
          [s.solids[0], ...PLATFORMS, E.innerHeader].some(
            (r) => Math.abs(p.y + p.h - r.y) < 0.01 && p.x < r.x + r.w && p.x + p.w > r.x,
          ),
          'every landing has a visible supporting surface',
        );
    }
  }
});
test('the clipped sky corners cannot be entered by walking or jumping', () => {
  const s = make();
  s.devSkip('upper');
  for (const x of [700, 1910]) {
    stand(s, 0, x, -160);
    s.players[0].grounded = false;
    for (let i = 0; i < 180; i++) {
      s.update(DT, [{ move: x < 1320 ? -1 : 1, jump: i === 0 }, {}]);
      const p = s.players[0],
        half = outerHalfWidth(p.y);
      assert.ok(p.x >= INTERIOR.center - half + 7.99);
      assert.ok(p.x + p.w <= INTERIOR.center + half - 7.99);
    }
  }
});
