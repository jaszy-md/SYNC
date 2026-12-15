import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage3 } from '../src/stages/stage03/stage03.js';
import { StageManager, AVAILABLE_STAGES } from '../src/core/stageManager.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { createSessionState } from '../src/core/gameState.js';
import {
  ENTRANCE as E,
  COUNTERWEIGHT as C,
  SOLAR as S,
  SECRET as G,
  worldSolids,
} from '../src/stages/stage03/stage03Layout.js';
import { CHAMBER } from '../src/stages/stage03/diamondChamber.js';
import { checkTraps } from '../src/stages/stage03/pyramidTraps.js';
import { EgyptPuzzlePanel } from '../src/stages/stage03/egyptPuzzlePanel.js';
import { destinationFor } from '../src/stages/stage03/stage03Transitions.js';
import { getStageBriefing } from '../src/ui/stageBriefings.js';
import { egyptIntroView } from '../src/ui/screens/egyptIntroScreen.js';
import { tick, stand, held, DT } from '../test-support/stage3Pilot.js';
const make = () => new Stage3(CHARACTERS.slice(0, 2));
const press = (s, id) => {
  const a = [{}, {}];
  a[id] = { interact: true };
  s.update(DT, a);
};

test('stage chain preserves selected characters and shared diamonds, with distinct Egyptian roles', () => {
  const m = new StageManager();
  assert.deepEqual(AVAILABLE_STAGES, [1, 2, 3]);
  const two = m.load(2, CHARACTERS.slice(2, 4));
  two.session.gems.blue = true;
  two.session.gems.green = true;
  const s = m.load(3, CHARACTERS.slice(2, 4));
  assert.equal(s.session, two.session);
  assert.equal(s.players[0].character, CHARACTERS[2]);
  assert.deepEqual(
    getStageBriefing(3).players.map((p) => p.role),
    ['Ancient Knowledge', 'Mechanical Strength'],
  );
  const html = egyptIntroView();
  assert.match(html, /sheet jungle-intro egypt-intro/);
  assert.match(html, /start-stage-3/);
  assert.doesNotMatch(html, /crew" hidden/);
});
test('only Mechanical Strength can collect and deliver all three entrance parts', () => {
  const s = make();
  stand(s, 0, E.parts[0].x, 3000);
  press(s, 0);
  assert.equal(s.entrance.carrier, null);
  for (let i = 0; i < 3; i++) {
    stand(s, 1, E.parts[i].x, 3000);
    press(s, 1);
    assert.equal(s.entrance.carrier, i);
    stand(s, 1, E.bench.x, 3000);
    press(s, 1);
  }
  assert.deepEqual(s.entrance.delivered, [true, true, true]);
  assert.equal(s.panel, null, 'reader has not decoded the mechanism');
  stand(s, 0, E.clue.x, 3000);
  press(s, 0);
  press(s, 1);
  assert.equal(s.panel.mode, 'mechanism');
});
test('a repaired gate requires simultaneous reader activation and mechanical lever', () => {
  const s = make();
  s.entrance.repaired = true;
  stand(s, 0, E.bench.x, 3000);
  stand(s, 1, E.winch.x, 3000);
  tick(s, 5, () => [{}, held()]);
  assert.equal(s.entrance.progress, 0);
  tick(s, 5, () => [held(), held()]);
  assert.equal(s.entrance.done, true);
  assert.ok(Number.isFinite(s.taskTimes[1]));
});
test('panel rejects an undecoded or incorrectly rotated part and preserves it for retry', () => {
  const s = make(),
    q = new EgyptPuzzlePanel('altar', () => {});
  q.update(DT, s, [{}, {}]);
  const p = q.parts[0],
    slot = q.slots.find((t) => t.kind === 0);
  q.pointerDown(p);
  q.update(DT, s, [{}, {}]);
  q.pointerDown(slot);
  q.update(DT, s, [{}, {}]);
  assert.equal(p.placed, false);
  assert.equal(q.held, null);
  assert.equal(p.x, 160);
  assert.ok(q.error > 0);
});
test('all three panel modes require both reader selection and individual rotated placements', () => {
  for (const mode of ['mechanism', 'altar', 'diamonds']) {
    const s = make();
    let solved = 0;
    const q = new EgyptPuzzlePanel(mode, () => solved++);
    s.panel = q;
    for (let i = 0; i < 3; i++) {
      if (i) {
        q.update(DT, s, [{ move: 1 }, {}]);
        q.update(DT, s, [{}, {}]);
      }
      q.update(DT, s, [{ interact: true }, {}]);
      const p = q.parts[i],
        slot = q.slots.find((t) => t.kind === i);
      q.pointerDown(p);
      q.update(DT, s, [{}, {}]);
      assert.equal(q.held, i);
      for (let j = 0; j < slot.angle; j++) q.update(DT, s, [{}, { crafting: { cancel: true } }]);
      q.pointerDown(slot);
      q.update(DT, s, [{}, {}]);
      assert.equal(p.placed, true);
    }
    assert.equal(solved, 1);
    assert.equal(q.visible, false);
    assert.equal(q.solved, true);
  }
});
test('closing a panel returns the carried part and freezes the world while both players operate it', () => {
  const s = make(),
    q = new EgyptPuzzlePanel('mechanism', () => {});
  s.panel = q;
  const y = s.players[0].y,
    t = s.time;
  q.pointerDown(q.parts[0]);
  s.update(DT, [{ interact: true }, {}]);
  assert.equal(q.held, 0);
  tick(s, 1, () => [{}, {}]);
  assert.equal(s.time, t);
  assert.equal(s.players[0].y, y);
  s.update(DT, [{}, { crafting: { close: true } }]);
  assert.equal(q.held, null);
  assert.equal(q.visible, false);
});
test('counterweight control hands over to the reader before the mechanical partner can ascend', () => {
  const s = make();
  s.devSkip('counterweight');
  stand(s, 0, C.latch.x, C.ledge.y);
  stand(s, 1, C.winch.x, 2480);
  tick(s, 3, () => [{}, held()]);
  assert.equal(s.counterweight.done, false);
  press(s, 0);
  assert.equal(s.counterweight.remote, true);
  tick(s, 4);
  assert.equal(s.counterweight.liftY, C.lift.y);
  stand(s, 1, C.lift.x + 20, C.lift.y);
  tick(s, 4, () => [held(), {}]);
  assert.equal(s.counterweight.done, true);
  assert.equal(s.players[1].y + s.players[1].h, C.ledge.y);
});
test('staff pickup is role restricted and a real energy shot binds saw translation for seven seconds', () => {
  const s = make();
  s.devSkip('solar');
  stand(s, 1, S.staff.x, 1680);
  press(s, 1);
  assert.equal(s.weaponOwner, null);
  stand(s, 0, S.staff.x, 1680);
  press(s, 0);
  assert.equal(s.weaponOwner, 0);
  s.solar.heavy = 1;
  s.update(DT, [{}, {}]);
  stand(s, 0, 650, 1440);
  s.players[0].facing = 1;
  s.update(DT, [{ shoot: true }, {}]);
  assert.ok(s.staff.shots.length > 0);
  tick(s, 0.6);
  assert.ok(s.floors.saws[0].frozenUntil > s.time);
  const y = s.floors.saws[0].y;
  tick(s, 0.5);
  assert.equal(s.floors.saws[0].y, y);
});
test('a bound saw remains sharp; repeated contact costs one heart during respawn immunity', () => {
  const s = make();
  s.floors.freeze(0, s);
  const b = s.floors.saws[0];
  stand(s, 0, b.x - 10, b.y + 20);
  checkTraps(s);
  assert.equal(s.health[0].value, 3);
  checkTraps(s);
  assert.equal(s.health[0].value, 3);
  assert.ok(s.respawns[0].active);
});
test('collapsing floors recover; the moving wall can be held by the mechanical role', () => {
  const s = make();
  s.devSkip('solar');
  stand(s, 1, 300, 1560);
  s.time = 2;
  s.floors.update(1.4, s);
  assert.equal(s.floors.isOpen({ x: 300, y: 1560 }), true);
  s.time += 4;
  s.floors.update(DT, s);
  assert.equal(s.floors.isOpen({ x: 300, y: 1560 }), false);
  stand(s, 1, 875, 1320);
  s.currentInputs = [{}, held()];
  s.floors.update(DT, s);
  assert.equal(s.floors.wall.y, 1160);
});
test('the mummy awakens, relics are heavy-role only and staff activation requires an anchored restored altar', () => {
  const s = make();
  s.devSkip('solar');
  stand(s, 0, 435, 1500);
  press(s, 0);
  assert.equal(s.solar.relics[0], false);
  assert.notEqual(s.solar.awakeAt, null);
  stand(s, 1, 435, 1500);
  press(s, 1);
  assert.equal(s.solar.relics[0], true);
  s.solar.panel = { solved: true };
  s.onStaffHit({ kind: 'altar' });
  assert.equal(s.solar.done, false);
  s.solar.anchor = true;
  s.onStaffHit({ kind: 'altar' });
  assert.equal(s.solar.done, true);
  assert.ok(Number.isFinite(s.taskTimes[2]));
});
test('the hidden hatch needs both characters and opens a physical fall instead of teleporting', () => {
  const s = make();
  s.devSkip('solar');
  s.solar.relics[0] = true;
  s.secret.reveal = 1;
  stand(s, 0, 155, 1680);
  stand(s, 1, 800, 1680);
  s.secret.receiveShot(s, G.seal);
  assert.equal(s.secret.discovered, false);
  stand(s, 1, 165, 1680);
  const y = s.players[0].y;
  s.secret.receiveShot(s, G.seal);
  assert.equal(s.secret.discovered, true);
  assert.equal(s.players[0].y, y);
  s.solids = worldSolids(s);
  tick(s, 0.1);
  assert.ok(s.players[0].y > y);
  assert.equal(s.session.gems.gold, false);
});
test('secret gem requires an energized cage plus both active players; the return lift carries both physically', () => {
  const s = make();
  s.devSkip('secret');
  s.solar.relics[0] = true;
  s.secret.discovered = true;
  s.secret.energized = true;
  stand(s, 0, G.gem.x, 1940);
  stand(s, 1, G.wheel.x, 2000);
  s.secret.update(2, s, [held(), {}]);
  assert.equal(s.secret.done, false);
  s.floors.freeze(1, s);
  s.secret.update(2, s, [held(), held()]);
  assert.equal(s.secret.done, true);
  assert.equal(s.session.gems.gold, true);
  assert.ok(Number.isFinite(s.secretAt));
  stand(s, 0, 350, 1940);
  stand(s, 1, 410, 1940);
  const y = s.players[0].y;
  s.secret.update(1, s, [held(), {}]);
  assert.equal(s.secret.liftY, 1940);
  s.secret.update(1, s, [held(), held()]);
  assert.ok(s.players[0].y < y);
  assert.equal(s.players[0].y + s.players[0].h, s.secret.liftY);
});
test('health exhaustion preserves diamonds and clears panel, projectiles, inventory and queued dialogue', () => {
  const s = make();
  s.session.gems.blue = true;
  s.session.gems.gold = true;
  s.panel = new EgyptPuzzlePanel('altar', () => {});
  s.talkQueue = [[1, 'old']];
  s.entrance.carrier = 1;
  s.staff.owner = 0;
  s.health[0].value = 1;
  s.hurt(0);
  assert.equal(s.session.gems.blue, true);
  assert.equal(s.session.gems.gold, true);
  assert.equal(s.panel, null);
  assert.deepEqual(s.talkQueue, []);
  assert.equal(s.entrance.carrier, null);
  assert.equal(s.staff.owner, null);
  assert.ok(s.opening.active);
});
test('nonfatal damage drops a heavy entrance part for a safe retry', () => {
  const s = make();
  s.entrance.carrier = 2;
  s.hurt(1);
  assert.equal(s.entrance.carrier, null);
  assert.equal(s.entrance.delivered[2], false);
});
test('camera keeps both players inside the viewport when they occupy distant heights', () => {
  const s = make();
  stand(s, 0, 100, 3000);
  stand(s, 1, 1050, 760);
  s.camera.update(DT, s.players);
  for (const p of s.players) {
    const q = s.camera.point(p);
    assert.ok(q.x >= 0 && q.x + q.w <= 1200);
    assert.ok(q.y >= 0 && q.y + q.h <= 660);
  }
});
test('regular portal works with missing diamonds; mandatory tasks and both players are still required', () => {
  const s = make();
  stand(s, 0, CHAMBER.regular.x, 760);
  stand(s, 1, CHAMBER.regular.x + 20, 760);
  s.chamber.update(2, s, [{}, {}]);
  assert.equal(s.destination, null);
  s.entrance.done = true;
  s.solar.done = true;
  s.chamber.update(1, s, [{}, {}]);
  s.chamber.update(1, s, [{}, {}]);
  assert.equal(s.destination.level, 2);
  assert.equal(s.session.gems.gold, false);
});
test('diamond mechanism needs all diamonds, separately placed rings and simultaneous staff plus anchor', () => {
  const s = make();
  s.devSkip('chamber');
  stand(s, 0, CHAMBER.clue.x, 760);
  stand(s, 1, CHAMBER.mechanism.x, 760);
  s.chamber.update(DT, s, [{ interact: true }, { interact: true }]);
  assert.equal(s.chamber.panel, null);
  s.session.gems = { blue: true, green: true, gold: true };
  s.chamber.update(DT, s, [{ interact: true }, { interact: true }]);
  assert.equal(s.chamber.panel.mode, 'diamonds');
  s.chamber.anchor = true;
  s.chamber.receiveShot(s);
  assert.equal(s.chamber.unlockedAt, null);
  s.chamber.panel.solved = true;
  s.chamber.anchor = false;
  s.chamber.receiveShot(s);
  assert.equal(s.chamber.unlockedAt, null);
  s.chamber.anchor = true;
  s.chamber.receiveShot(s);
  assert.notEqual(s.chamber.unlockedAt, null);
  assert.deepEqual(s.session.gems, { blue: true, green: true, gold: true });
});
test('alternate transformation has the specified dialogue and completes before the configurable handoff', () => {
  const s = make();
  s.destination = { route: 'alternate', level: 5 };
  s.exitAnimation = { t: 0, duration: 11, line: -1 };
  s.update(1, [{}, {}]);
  assert.equal(s.talk.text, "Huhhh... what's happening?");
  s.update(2.5, [{}, {}]);
  assert.equal(s.talk.text, "Something doesn't feel right...");
  s.update(2.5, [{}, {}]);
  assert.equal(s.talk.text, 'Look! Everything is changing!');
  assert.equal(s.complete, false);
  s.update(5, [{}, {}]);
  assert.equal(s.complete, true);
});
test('external destinations remain configurable and receive a detached progress snapshot', () => {
  const session = createSessionState();
  session.gems.gold = true;
  const result = destinationFor('regular', session);
  session.gems.gold = false;
  assert.equal(result.gems.gold, true);
  assert.equal(destinationFor('alternate', session).videoSrc, null);
  assert.throws(() => destinationFor('missing', session), /Unknown exit/);
});
