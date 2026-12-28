import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { createItems, giveItem, heldItems, itemOwner, playerItems } from '../src/core/inventory.js';
import { Stage3 } from '../src/stages/stage03/stage03.js';
import { destinationFor } from '../src/stages/stage03/stage03Transitions.js';
import { holderLayout } from '../src/ui/components/itemHolder.js';
import { TRAPS, WARNING } from '../src/stages/stage03/tomb/gemTraps.js';
import { HINT_FILE, loadHint } from '../src/stages/stage03/tomb/pots.js';
import { GEM_IDS, candidates, makeRiddle } from '../src/stages/stage03/tomb/riddle.js';
import { MAX_HEALTH } from '../src/stages/stage03/tomb/mummyBoss.js';
import {
  CHAMBER as C,
  ENTRY,
  GALLERY as G,
  SUMMIT as U,
  TERRACE as T,
} from '../src/stages/stage03/tomb/tombLayout.js';

const dt = 1 / 120;
const center = (p) => p.x + p.w / 2;
const make = (point) => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.devSkip(point ?? 'lower');
  return s;
};
// Runs with ordinary inputs until `done`, or fails after `seconds`.
const play = (s, inputs, done, seconds, what) => {
  for (let i = 0; i < seconds * 120; i++) {
    if (done()) return i / 120;
    s.update(dt, inputs(i));
  }
  assert.fail(`${what} was not reached`);
};
const wait = (s, seconds) => {
  for (let i = 0; i < seconds * 120; i++) s.update(dt, [{}, {}]);
};
const walk = (p, x, margin = 6) =>
  center(p) < x - margin ? { move: 1 } : center(p) > x + margin ? { move: -1 } : {};
const useDoor = (s, x, area) =>
  play(
    s,
    (i) => s.players.map((p, id) => ({ ...walk(p, x + (id ? 14 : -14)), interact: i % 60 === 59 })),
    () => s.tomb.area === area && !s.tomb.passage,
    12,
    area,
  );
const takeStaff = (s, id) => {
  const x = G.staff.x + G.staff.w / 2;
  play(
    s,
    (i) =>
      [0, 1].map((n) => (n === id ? { ...walk(s.players[n], x), interact: i % 30 === 0 } : {})),
    () => itemOwner(s.session, 'sun-staff') === id,
    5,
    'staff',
  );
  wait(s, 1.5);
};
const breakSaw = (s, id) =>
  play(
    s,
    () => [0, 1].map((n) => (n === id ? { ...walk(s.players[n], 1420), shoot: true } : {})),
    () => s.tomb.saw.brokenAt !== null,
    8,
    'broken saw',
  );

const takeGauntlet = (s, id) => {
  const x = s.tomb.gauntlet.x + 17;
  play(
    s,
    (i) =>
      [0, 1].map((n) => (n === id ? { ...walk(s.players[n], x), interact: i % 30 === 0 } : {})),
    () => s.tomb.gauntletOwner === id,
    12,
    'gauntlet',
  );
};
// One holds the stone up, the other lights the plate behind it.
const readWall = (s, holder, carrier) =>
  play(
    s,
    (i) => {
      const { wall } = s.tomb,
        x = C.plates[Math.max(0, wall.lit.indexOf(false))].x + 100,
        q = s.players[carrier],
        gap = x - center(q);
      const actions = [{}, {}];
      actions[holder] = { ...walk(s.players[holder], x), gauntletHeld: true };
      actions[carrier] =
        Math.abs(gap) > 250 || Math.sign(gap) !== q.facing
          ? { move: Math.sign(gap) }
          : { shoot: i % 30 === 0 };
      return actions;
    },
    () => s.tomb.wall.read,
    40,
    'read wall',
  );

// The partner climbs a ledge pair on one side and jumps when the mummy comes close.
const fight = (s, staff, { stomps = true, shoots = true } = {}) => {
  const other = 1 - staff;
  return (i) => {
    const { boss } = s.tomb,
      p = s.players[other],
      q = s.players[staff];
    const actions = [{}, {}];
    if (shoots && boss.fighting) {
      const toBoss = boss.x - center(q);
      actions[staff] =
        Math.abs(toBoss) < 190 && boss.state !== 'open'
          ? { move: toBoss > 0 ? -1 : 1, jump: i % 90 < 45 }
          : Math.sign(toBoss) === q.facing
            ? { shoot: true }
            : { move: Math.sign(toBoss) };
    }
    if (stomps && boss.fighting) {
      const feet = p.y + p.h;
      const left = boss.x < 1320,
        low = left ? 850 : 1790,
        high = left ? 1030 : 1610;
      if (!p.grounded && feet < C.floor - 128)
        actions[other] = ['walk', 'windUp'].includes(boss.state)
          ? walk(p, boss.x, 4)
          : walk(p, high);
      else if (Math.abs(feet - 1814) < 3)
        actions[other] =
          Math.abs(boss.x - center(p)) < 150 && ['walk', 'windUp'].includes(boss.state)
            ? { ...walk(p, boss.x, 4), jump: true }
            : walk(p, high);
      else if (Math.abs(feet - 1876) < 3)
        actions[other] = { ...walk(p, high), jump: Math.abs(center(p) - high) < 185 };
      else actions[other] = { ...walk(p, low), jump: Math.abs(center(p) - low) < 75 };
    }
    return actions;
  };
};

test('two players can play the whole hidden route with ordinary inputs', () => {
  const s = make();
  s.scales.done = true;
  s.scales.gateProgress = 1;
  s.players.forEach((p, id) =>
    Object.assign(p, {
      x: ENTRY.x + 25 + id * 20,
      y: ENTRY.y + ENTRY.h - p.h,
      grounded: true,
    }),
  );
  const cameraBelow = s.camera.y;
  useDoor(s, ENTRY.x + ENTRY.w / 2, 'gallery');
  assert.ok(s.camera.y < cameraBelow);
  assert.equal(s.weaponOwner, null);
  takeStaff(s, 1);
  assert.equal(s.weaponOwner, 1);
  assert.deepEqual(playerItems(s.session, 1), ['sun-staff']);
  breakSaw(s, 1);
  play(
    s,
    () => s.players.map((p, id) => walk(p, id ? 1660 : 1740)),
    () => s.tomb.area === 'chamber',
    12,
    'chamber',
  );
  const { boss, chest, wall } = s.tomb;
  play(s, fight(s, 1), () => boss.gone, 240, 'defeated mummy');
  s.update(dt, [{}, {}]);
  takeGauntlet(s, 0);
  play(
    s,
    () => [{}, {}],
    () => chest.spread === 1,
    5,
    'open chest',
  );
  readWall(s, 0, 1);
  // Only what the walls say decides.
  const [gold] = candidates(wall.clues);
  play(
    s,
    (i) => {
      const together = s.players.every((p) => chest.near(p) === gold);
      return s.players.map((p, id) => ({
        ...walk(p, C.gems[gold] + (id ? 12 : -12)),
        jump: !together && i % 100 === 0,
        interact: together,
      }));
    },
    () => chest.solved,
    15,
    'right gem',
  );
  assert.equal(s.session.gems.gold, true);
  useDoor(s, C.exit.x + C.exit.w / 2, 'terrace');
  assert.equal(itemOwner(s.session, 'sun-staff'), 1);
  assert.equal(itemOwner(s.session, 'relic-gauntlet'), 0);
  play(
    s,
    () => [
      walk(s.players[0], 1560),
      s.players[1].facing > 0 && center(s.players[1]) < 1625
        ? { shoot: true }
        : { move: center(s.players[1]) > 1545 ? -1 : 1 },
    ],
    () => s.tomb.bar.brokenAt !== null,
    15,
    'broken saw bar',
  );
  useDoor(s, T.doors.top.x + T.doors.top.w / 2, 'summit');
});

test('the left route skips the chamber and keeps the staff', () => {
  const s = make('staf');
  takeStaff(s, 0);
  assert.equal(s.tomb.stairs, 1);
  const goals = [
    [1150, G.floor],
    ...G.steps.map((r) => [r.x + r.w / 2, r.y]),
    [G.upperDoor.x + 42, G.landing.y],
  ];
  const at = [0, 0];
  play(
    s,
    (i) =>
      s.players.map((p, id) => {
        const feet = p.y + p.h;
        while (
          at[id] < goals.length - 1 &&
          p.grounded &&
          Math.abs(feet - goals[at[id]][1]) < 3 &&
          Math.abs(center(p) - goals[at[id]][0]) < 25
        )
          at[id]++;
        const [x, y] = goals[at[id]];
        return {
          ...walk(p, x),
          jump: p.grounded ? feet > y + 3 && i % 4 === 0 : true,
          interact: i % 60 === 59,
        };
      }),
    () => s.tomb.area === 'terrace',
    25,
    'terrace',
  );
  assert.equal(s.tomb.fallen, false);
  assert.notEqual(s.session.gems.gold, true);
  assert.equal(itemOwner(s.session, 'sun-staff'), 0);
});

test('neither player can beat the mummy alone', () => {
  for (const alone of [{ stomps: false }, { shoots: false }]) {
    const s = make('mummie');
    const actions = fight(s, 1, alone);
    let tried = false;
    for (let i = 0; i < 60 * 120; i++) {
      s.update(dt, actions(i));
      // The solo player really attacks: the partner opens him, or the carrier fires.
      tried ||=
        alone.shoots === false ? s.tomb.boss.state === 'open' : s.tomb.staff.shots.length > 0;
    }
    assert.equal(s.tomb.boss.health, MAX_HEALTH);
    assert.equal(s.tomb.boss.gone, false);
    assert.equal(tried, true);
  }
});

test('the staff carrier cannot open the wrappings and shots only count while they are open', () => {
  const s = make('mummie');
  const { boss } = s.tomb;
  boss.go('walk');
  boss.hit(s.time);
  assert.equal(boss.health, MAX_HEALTH);
  const land = (id) => {
    Object.assign(s.players[id], {
      x: boss.x - 14,
      y: C.floor - 129 - 60,
      vy: 240,
      grounded: false,
    });
    wait(s, 0.05);
  };
  land(1);
  assert.equal(boss.state, 'walk');
  land(0);
  assert.equal(boss.state, 'open');
  boss.hit(s.time);
  assert.equal(boss.health, MAX_HEALTH - 1);
});

test('the weak floor drops one player and the partner comes after them by itself', () => {
  // Also from the far left, below and on top of the steps.
  for (const [x, feet] of [
    [1340, G.floor],
    [900, G.floor],
    [780, G.landing.y],
  ])
    for (const faller of [0, 1]) {
      const s = make('staf');
      s.tomb.staff.take(1);
      s.tomb.stairs = 1;
      s.tomb.saw = { hits: 3, brokenAt: 0, hitAt: 0 };
      s.players[faller].x = 1700;
      Object.assign(s.players[1 - faller], { x, y: feet - 56 });
      wait(s, 1);
      assert.equal(s.tomb.fallen, true);
      assert.ok(s.players[faller].y > G.floor);
      assert.equal(s.tomb.area, 'gallery');
      assert.equal(s.talk.text, 'Aaahh!');
      wait(s, 0.9);
      assert.equal(s.talk.text, 'Ik kom je helpen!');
      // The partner holds the other way, and still arrives.
      const wrong = [{}, {}];
      wrong[1 - faller] = { move: -1 };
      play(
        s,
        () => wrong,
        () => s.tomb.area === 'chamber',
        9,
        'rescue',
      );
      assert.equal(itemOwner(s.session, 'sun-staff'), 1);
    }
});

test('a blocked shot makes the mummy stagger, but he cannot be pinned down', () => {
  const s = make('mummie');
  const { boss } = s.tomb;
  boss.go('walk');
  boss.hit(s.time);
  const x = boss.x;
  wait(s, 0.9);
  assert.equal(boss.x, x);
  boss.hit(s.time);
  wait(s, 0.5);
  boss.hit(s.time);
  assert.notEqual(boss.x, x);
  assert.equal(boss.health, MAX_HEALTH);
});

test('Mica stays silent and only asks for attention when the players are stuck', () => {
  const s = make('mummie');
  wait(s, 6);
  assert.equal(s.helpMarker, undefined);
  assert.equal(s.needsHint, false);
  s.tomb.progressAt = s.time - 26;
  assert.equal(s.needsHint, true);
  assert.match(s.getHintMessage(), /hoofd/);
  assert.equal(s.needsHint, false);
});

test('losing all health restarts the fight in the chamber with the staff', () => {
  const s = make('mummie');
  wait(s, 5);
  s.tomb.boss.health = 1;
  Object.assign(s.health[0], { value: 1, invulnerable: 0 });
  s.tomb.hurt(0, s, 0);
  assert.equal(s.tomb.area, 'chamber');
  assert.equal(s.tomb.boss.health, MAX_HEALTH);
  assert.deepEqual(
    s.health.map((h) => h.value),
    s.health.map((h) => h.max),
  );
  assert.equal(itemOwner(s.session, 'sun-staff'), 1);
  wait(s, 4);
  assert.ok(s.tomb.boss.fighting);
});

const openChest = (owner = 1) => {
  const s = make('kist');
  if (owner !== 1) s.tomb.staff.take(owner);
  s.update(dt, [{}, {}]);
  takeGauntlet(s, 1 - owner);
  play(
    s,
    () => [{}, {}],
    () => s.tomb.chest.spread === 1,
    5,
    'open chest',
  );
  return s;
};
const choose = (s, slot) => {
  s.players.forEach((p) => Object.assign(p, { x: C.gems[slot] - 14, y: C.floor - 56, vy: 0 }));
  wait(s, 0.1);
  s.update(dt, [{ interact: true }, {}]);
};

test('every riddle has one answer that needs all three walls and is never named', () => {
  const answers = new Set();
  for (let i = 0; i < 3000; i++) {
    const { order, truth, clues } = makeRiddle();
    assert.deepEqual([...order].sort(), [...GEM_IDS].sort());
    assert.deepEqual(candidates(clues), [truth]);
    for (let skip = 0; skip < 3; skip++)
      assert.ok(candidates(clues.filter((_, n) => n !== skip)).length > 1);
    assert.ok(!clues.some(({ gem }) => gem === order[truth]));
    assert.ok(new Set(clues.map(({ gem }) => gem).filter(Boolean)).size <= 3);
    answers.add(order[truth]);
  }
  assert.equal(answers.size, GEM_IDS.length);
});

test('the walls need both items: light alone or lifting alone reads only the free plate', () => {
  const s = openChest();
  const [free, left] = C.plates;
  s.players[1].x = left.x + 40;
  s.players[1].facing = 1;
  for (let i = 0; i < 240; i++) s.update(dt, [{}, { shoot: i % 40 === 0 }]);
  assert.equal(s.tomb.wall.lit[C.plates.indexOf(free)], true);
  assert.equal(s.tomb.wall.lit[1], false);
  s.players[0].x = left.x + left.w / 2 - 14;
  for (let i = 0; i < 240; i++) s.update(dt, [{ gauntletHeld: true }, {}]);
  assert.equal(s.tomb.wall.lift[1], 1);
  assert.equal(s.tomb.wall.lit[1], false);
  // The carrier of the staff cannot lift it.
  wait(s, 1);
  s.players[0].x = 1300;
  s.players[1].x = left.x + left.w / 2 - 14;
  for (let i = 0; i < 120; i++) s.update(dt, [{}, { gauntletHeld: true }]);
  assert.equal(s.tomb.wall.lift[1], 0);
});

test('one player cannot choose, and every wrong gem has its own trap and is crossed out', () => {
  const s = openChest();
  s.players[0].x = C.gems[0] - 14;
  s.players[1].x = C.gems[4] - 14;
  wait(s, 0.2);
  s.update(dt, [{ interact: true }, {}]);
  assert.equal(s.tomb.chest.state, 'open');
  const seen = new Set();
  const { wall, chest, traps } = s.tomb,
    { clues } = wall;
  wall.light(C.plates[1]);
  for (const [slot, gem] of wall.order.entries()) {
    if (slot === wall.truth || wall.out[slot]) continue;
    choose(s, slot);
    assert.equal(chest.state, 'shut');
    assert.equal(traps.kind, gem);
    seen.add(gem);
    play(
      s,
      () => [{}, {}],
      () => chest.state === 'open' && chest.spread === 1,
      TRAPS[gem].time + 4,
      'open again',
    );
    // The clues stay, what was read stays readable, and this gem cannot be taken again.
    assert.equal(wall.clues, clues);
    assert.deepEqual(wall.lit, [false, true, false]);
    assert.equal(wall.out[slot], true);
    choose(s, slot);
    assert.equal(chest.state, 'open');
    assert.equal(s.tomb.area, 'chamber');
    assert.equal(s.session.gems.gold, false);
  }
  assert.equal(seen.size, 4);
  assert.equal(wall.out[wall.truth], false);
  assert.equal(Object.keys(TRAPS).length, GEM_IDS.length);
});

test('reading the wall dims what it rules out, and Mica never gives the answer away', () => {
  for (let n = 0; n < 40; n++) {
    const { wall } = new Stage3(CHARACTERS.slice(0, 2)).tomb;
    assert.equal(wall.clues[0].kind, 'not');
    wall.light(C.plates[0]);
    assert.equal(wall.out.filter(Boolean).length, 2);
    assert.ok(wall.crossOff());
    assert.equal(wall.crossOff(), null);
    assert.equal(wall.out.filter((out) => !out).length, 2);
    assert.equal(wall.out[wall.truth], false);
  }
});

test('the ray of the gauntlet smashes pots and holds a rolling saw', () => {
  const s = make('terras');
  giveItem(s.session, 0, 'relic-gauntlet');
  const { bar, pots } = s.tomb,
    held = [{ gauntletHeld: true }, {}];
  Object.assign(s.players[0], { x: 920, facing: -1 });
  s.players[1].x = 1200;
  for (let i = 0; i < 240; i++) s.update(dt, held);
  assert.ok(pots.standing('terrace').length < 10);
  Object.assign(s.players[0], { x: 1600, facing: 1 });
  play(
    s,
    () => held,
    () => bar.held,
    4,
    'held saw',
  );
  const { x } = bar;
  for (let i = 0; i < 120; i++) s.update(dt, held);
  assert.equal(bar.x, x);
  wait(s, 0.5);
  assert.notEqual(bar.x, x);
});

test('the traps do what they threaten, and there is always a way out', () => {
  const start = (kind) => {
    const s = openChest();
    s.tomb.chest.go('shut');
    s.tomb.traps.start(kind);
    s.players.forEach((p, id) => Object.assign(p, { x: 1200 + id * 60, y: C.floor - 56 }));
    return s;
  };
  const left = (s) => s.health.map((h) => h.value);
  const ledges = (s) =>
    s.players.forEach((p, id) => Object.assign(p, { x: 975 + id * 40, y: 1758 }));
  // Whoever just stands there is hurt by every one of them, but never during the warning.
  for (const kind of GEM_IDS) {
    const hit = start(kind);
    wait(hit, WARNING - 0.05);
    assert.deepEqual(left(hit), [4, 4], kind);
    assert.ok(hit.tomb.shake > 0);
    wait(hit, TRAPS[kind].time);
    assert.ok(left(hit).some((v) => v < 4) || hit.tomb.retries > 0, kind);
    assert.equal(hit.tomb.traps.heavy, false);
    if (kind === 'amethyst') continue;
    const safe = start(kind);
    ledges(safe);
    wait(safe, TRAPS[kind].time + WARNING);
    assert.deepEqual(left(safe), [4, 4], kind);
  }
  // In the dark, and after a second mistake everywhere, blocks fall where someone stands still.
  for (const [kind, mistakes] of [
    ['amethyst', 1],
    ['amethyst', 2],
    ['emerald', 2],
  ]) {
    const still = start(kind);
    if (mistakes === 2) still.tomb.traps.start(kind);
    assert.equal(still.tomb.traps.heavy, mistakes === 2);
    ledges(still);
    if (kind === 'emerald') {
      wait(still, TRAPS[kind].time);
      assert.ok(left(still).some((v) => v < 4));
      continue;
    }
    const moving = start(kind);
    if (mistakes === 2) moving.tomb.traps.start(kind);
    play(
      moving,
      () => {
        // Step off the light on the floor, towards the middle of the room when in doubt.
        const { all } = moving.tomb.traps.stones;
        return moving.players.map((p) => {
          const stone = all.find((r) => r.brokenAt === null && Math.abs(r.x - center(p)) < 60);
          if (!stone) return {};
          const gap = center(p) - stone.x;
          return { move: Math.abs(gap) < 12 ? Math.sign(1320 - center(p)) || 1 : Math.sign(gap) };
        });
      },
      () => !moving.tomb.traps.active,
      14,
      'end of the dark',
    );
    assert.deepEqual(left(moving), [4, 4], 'stepping off the light is enough');
  }
  // Losing the last health in a trap ends the trap, not the chamber.
  const last = start('ruby');
  last.health.forEach((h) => (h.value = 1));
  wait(last, 9);
  assert.ok(last.tomb.retries > 0);
  assert.equal(last.tomb.area, 'chamber');
  assert.equal(last.tomb.chest.state, 'open');
  const wave = start('sapphire');
  wait(wave, 3.4 + WARNING);
  assert.ok(wave.players.every((p) => p.x > 1800));
  wait(wave, 3.4);
  assert.ok(wave.players.every((p) => p.x < 800));
  for (let i = 0; i < 60; i++) wave.update(dt, [{ move: 1 }, { move: 1 }]);
  assert.ok(wave.players.every((p) => p.x > 800));
  // Staff and gauntlet both stop the scarabs.
  const swarm = start('emerald');
  wait(swarm, WARNING + 1);
  Object.assign(swarm.players[1], { x: 1050, facing: -1 });
  const first = swarm.tomb.traps.swarm.all[0];
  for (let i = 0; i < 90; i++) swarm.update(dt, [{}, { shoot: i % 30 === 0 }]);
  assert.notEqual(first.brokenAt, null);
  swarm.tomb.traps.swarm.all = [
    { x: 1400, y: C.floor - 20, w: 34, h: 20, dir: -1, middle: 1417, brokenAt: null },
  ];
  const [target] = swarm.tomb.traps.swarm.all;
  Object.assign(swarm.players[0], { x: 1240, y: C.floor - 56, facing: 1 });
  swarm.players[1].x = 900;
  for (let i = 0; i < 60 && target.brokenAt === null; i++)
    swarm.update(dt, [{ gauntletHeld: true }, {}]);
  assert.notEqual(target.brokenAt, null);
  assert.ok(target.x > swarm.players[0].x + 40);
  const mirror = start('emerald');
  wait(mirror, WARNING);
  const { x } = mirror.players[0];
  for (let i = 0; i < 60; i++) mirror.update(dt, [{ move: 1 }, {}]);
  assert.ok(mirror.players[0].x < x - 20);
  const night = start('amethyst');
  wait(night, 1.2 + WARNING);
  assert.ok(night.players[0].x > night.players[1].x);
  // The staff can break the rolling saw as well.
  const saw = start('ruby');
  ledges(saw);
  const { bar } = saw.tomb.traps;
  for (let i = 0; i < (9 + WARNING) * 120 && bar.brokenAt === null; i++)
    saw.update(dt, [{}, { shoot: i % 60 === 0 }]);
  assert.notEqual(bar.brokenAt, null);
});

test('a group of seven gives the note, a later group a cockroach, loose pots nothing', () => {
  const s = make('staf');
  const { pots } = s.tomb;
  for (const area of ['gallery', 'chamber', 'terrace']) {
    assert.equal(pots.all.filter((p) => p.area === area && p.grouped).length, 7);
    assert.ok(pots.all.some((p) => p.area === area && !p.grouped));
  }
  s.tomb.staff.take(1);
  Object.assign(s.players[1], { x: 930, facing: -1 });
  s.update(dt, [{}, { shoot: true }]);
  wait(s, 0.5);
  assert.equal(pots.broken, 1);
  assert.equal(s.talk.text, 'Oeh, ik hou van potjes schieten!');
  const smash = (area, grouped) =>
    pots
      .standing(area)
      .filter((p) => p.grouped === grouped)
      .forEach((p) => pots.break(p, s, 1));
  smash('gallery', false);
  assert.equal(pots.note, null);
  smash('gallery', true);
  assert.equal(pots.note.area, 'gallery');
  // Unread: a later group shows the note once more.
  smash('chamber', true);
  assert.equal(pots.note.area, 'chamber');
  assert.equal(pots.roaches.length, 0);
  pots.note = { ...pots.note, area: 'gallery', y: G.floor - 25 };
  const at = s.camera.point(pots.note);
  s.pointerDown(at.x - 200, at.y);
  assert.equal(pots.open, false);
  s.pointerDown(at.x + 13, at.y + 12);
  assert.equal(pots.open, true);
  // The world waits while they read, and the interact button closes it.
  const { x } = s.players[0];
  for (let i = 0; i < 60; i++) s.update(dt, [{ move: 1 }, {}]);
  assert.equal(s.players[0].x, x);
  s.update(dt, [{ interact: true }, {}]);
  assert.equal(pots.open, false);
  smash('terrace', true);
  assert.equal(pots.roaches.length, 1);
});

test('the hint comes from the JSON file, and a broken file never stops the game', async () => {
  const text = await readFile(new URL('../public' + HINT_FILE, import.meta.url), 'utf8');
  const hint = await loadHint(async () => ({ json: async () => JSON.parse(text) }));
  assert.equal(hint.hint, JSON.parse(text).hint);
  const broken = await loadHint(async () => ({ json: async () => JSON.parse('{') }));
  assert.match(broken.hint, /level3-hint\.json/);
});

test('the top leads to Level 5 with three diamonds and to Level 2 without', () => {
  for (const [gems, level, route] of [
    [{ blue: true, green: true, gold: true }, 5, 'alternate'],
    [{ blue: true, green: false, gold: true }, 2, 'regular'],
    [{ blue: false, green: false, gold: false }, 2, 'regular'],
  ]) {
    const s = make('top');
    Object.assign(s.session.gems, gems);
    s.players[0].x = U.altar.x;
    wait(s, 0.2);
    s.players[1].x = 1500;
    s.update(dt, [{ interact: true }, {}]);
    assert.equal(s.tomb.finale, null);
    s.players[1].x = U.altar.x + 80;
    s.update(dt, [{ interact: true }, {}]);
    assert.equal(s.tomb.finale.all, level === 5);
    if (level === 2) {
      // No ending up here: one floor down, and out by a door that was hidden before.
      wait(s, 6);
      assert.equal(s.tomb.area, 'terrace');
      assert.equal(s.complete, false);
      assert.ok(s.players.every((p) => p.grounded && p.y + p.h === T.floor));
      assert.equal(s.tomb.door.area, 'level2');
      const x = T.doors.level2.x + 45;
      play(
        s,
        (i) => s.players.map((p) => ({ ...walk(p, x), interact: i % 60 === 59 })),
        () => s.complete,
        8,
        'Level 2 door',
      );
    } else wait(s, 14);
    assert.equal(s.complete, true);
    assert.equal(s.destination.level, level);
    assert.equal(s.destination.route, route);
    assert.deepEqual(s.destination.gems, gems);
  }
});

test('the players stay on the top of the pyramid', () => {
  for (const move of [-1, 1]) {
    const s = make('top');
    for (let i = 0; i < 4 * 120; i++)
      s.update(dt, [
        { move, jump: i % 50 === 0 },
        { move, jump: i % 70 === 0 },
      ]);
    for (const p of s.players) {
      assert.ok(p.y + p.h <= U.floor + 1);
      assert.ok(Math.abs(center(p) - 1320) < U.width / 2);
    }
  }
});

test('a new attempt starts over with the diamond, the items, the pots and the riddle', () => {
  const s = make('kist');
  s.update(dt, [{}, {}]);
  takeGauntlet(s, 0);
  Object.assign(s.session.gems, { blue: true, green: true, gold: true });
  s.tomb.pots.break(s.tomb.pots.all[0], s, 1);
  s.tomb.pots.read = true;
  const again = new Stage3(CHARACTERS.slice(0, 2), Math.random, s.session);
  assert.deepEqual(again.session.gems, { blue: true, green: true, gold: false });
  assert.deepEqual(again.session.items, [[], []]);
  assert.ok(again.tomb.pots.all.every((p) => p.brokenAt === null));
  assert.equal(again.tomb.pots.read, false);
});

test('later levels receive the staff, and a new attempt finds it on the pedestal again', () => {
  const s = make('terras');
  const next = destinationFor('alternate', s.session);
  assert.deepEqual(next.items, [[], ['sun-staff']]);
  const again = new Stage3(CHARACTERS.slice(0, 2), undefined, s.session);
  assert.equal(itemOwner(again.session, 'sun-staff'), null);
});

test('the holder reads the tools of the earlier stages without changing them', () => {
  const session = { items: createItems() };
  const players = [{ abilities: {} }, { abilities: { carryCell: true } }];
  const one = {
    id: 1,
    session,
    players,
    blaster: { owner: 0 },
    cell: { state: 'CARRIED' },
    door: { state: 'LOCKED' },
    keyCarrier: 0,
  };
  assert.deepEqual(heldItems(one), [['blaster', 'key'], ['battery']]);
  const two = {
    id: 2,
    session,
    players,
    crafting: { busy: true, owner: 1, hammer: { equipped: true } },
    plank: { carrier: null },
    maze: { key: { carrier: 0 }, diamond: { carrier: null } },
  };
  assert.deepEqual(heldItems(two), [['key'], ['hammer']]);
  assert.deepEqual(session.items, [[], []]);
  const [a, b] = holderLayout([[], ['key', 'hammer', 'planks']]);
  assert.ok(a.x + a.w < b.x && b.slots === 3 && b.x + b.w < 900);
});

const autoplay = (s, seconds, route = 'regular') => {
  s.startAutoplay();
  // Pressing buttons meanwhile must not disturb it.
  const noise = [
    { move: -1, jump: true },
    { move: 1, interact: true, shoot: true },
  ];
  for (let i = 0; i < seconds * 120 && s.autoplay?.active; i++) s.update(dt, noise);
  assert.equal(s.autoplay?.active, false, s.autoplay?.label);
  assert.equal(s.tomb.area, route === 'regular' ? 'terrace' : 'summit', s.autoplay.label);
  wait(s, 14);
  assert.equal(s.complete, true);
  assert.equal(s.destination.route, route);
};

test('autoplay plays Stage 3 from the entrance to the next world', () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  Object.assign(s.session.gems, { blue: true, green: true });
  autoplay(s, 220, 'alternate');
  assert.equal(s.scales.done, true);
  assert.equal(s.tomb.saw.hits, 3);
  assert.equal(s.tomb.fallen, true);
  assert.equal(s.tomb.boss.gone, true);
  assert.equal(s.session.gems.gold, true);
  assert.notEqual(itemOwner(s.session, 'sun-staff'), null);
});

test('autoplay can take over in every room, whoever carries the staff', () => {
  for (const point of ['staf', 'mummie', 'kist', 'terras', 'top'])
    for (const owner of [0, 1]) {
      const s = make(point);
      if (point !== 'staf') s.tomb.staff.take(owner);
      wait(s, 1);
      autoplay(s, 120);
    }
  // The carrier already stands at the saw, but looks the other way.
  for (const x of [1398, 1422, 1426]) {
    const s = make('staf');
    s.tomb.staff.take(0);
    s.tomb.stairs = 1;
    Object.assign(s.players[0], { x, facing: -1 });
    autoplay(s, 120);
  }
});

test('stopping autoplay in the chamber gives the controls back in the same run', () => {
  const s = make('mummie');
  s.startAutoplay();
  wait(s, 8);
  s.stopAutoplay();
  const { health } = s.tomb.boss;
  const { x } = s.players[1];
  s.tomb.boss.go('roar');
  wait(s, 0.5);
  play(
    s,
    () => [{}, { move: x > 1300 ? -1 : 1 }],
    () => Math.abs(s.players[1].x - x) > 20,
    2,
    'control',
  );
  assert.equal(s.tomb.boss.health, health);
});
