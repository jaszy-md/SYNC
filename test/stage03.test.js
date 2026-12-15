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
  roomDoor,
} from '../src/stages/stage03/stage03Layout.js';
import { CHAMBER } from '../src/stages/stage03/diamondChamber.js';
import { trapState, gallerySaw } from '../src/stages/stage03/pyramidTraps.js';
import { destinationFor } from '../src/stages/stage03/stage03Transitions.js';
import { getStageBriefing } from '../src/ui/stageBriefings.js';
import { egyptIntroView } from '../src/ui/screens/egyptIntroScreen.js';
import { idle } from '../test-support/stage.js';
import { tick, stand, held, DT } from '../test-support/stage3Pilot.js';
const make = () => new Stage3(CHARACTERS.slice(0, 2));
const press = (s, id, other = idle()) => {
  const a = [other, other];
  a[id] = { ...held(), interact: true };
  s.update(DT, a);
};
const shoot = (s, seconds = 0.6) => tick(s, seconds, () => [{ ...idle(), shoot: true }, held()]);

test('stage chain retains characters and gems; Egypt reuses the crew transition and has new skills', () => {
  const m = new StageManager();
  assert.deepEqual(AVAILABLE_STAGES, [1, 2, 3]);
  const two = m.load(2, CHARACTERS.slice(2, 4));
  two.session.gems.blue = true;
  two.session.gems.green = true;
  const s = m.load(3, CHARACTERS.slice(2, 4));
  assert.equal(s.session, two.session);
  assert.equal(s.players[0].character, CHARACTERS[2]);
  assert.equal(getStageBriefing(3).players[0].role, 'Lichtdrager');
  assert.equal(getStageBriefing(3).players[1].role, 'Ankerwachter');
  const html = egyptIntroView();
  assert.match(html, /sheet jungle-intro egypt-intro/);
  assert.match(html, /start-stage-3/);
  assert.doesNotMatch(html, /crew" hidden/);
});

test('entrance ratchets need the upper reader and the active ground operator at both stops', () => {
  const s = make();
  stand(s, 1, E.winch.x);
  stand(s, 0, E.locks[0].x, 400);
  tick(s, 3, () => [idle(), held()]);
  assert.equal(s.entrance.progress, 0.4);
  assert.equal(s.entranceOpen, false);
  press(s, 0);
  assert.equal(s.entrance.released, 0, 'no partner holding the wheel');
  press(s, 1, held());
  assert.equal(s.entrance.released, 0, 'wrong role cannot release the lock');
  press(s, 0, held());
  assert.equal(s.entrance.released, 1);
  tick(s, 2, () => [idle(), held()]);
  assert.equal(s.entrance.progress, 0.75);
  press(s, 0, held());
  assert.equal(s.entrance.released, 1, 'must move to the second lock');
  stand(s, 0, E.locks[1].x, 400);
  press(s, 0, held());
  tick(s, 1.3, () => [idle(), held()]);
  assert.equal(s.entranceOpen, true);
  assert.ok(Number.isFinite(s.taskTimes[1]));
});

test('gallery requires control handoff, descending for the partner and raising that partner', () => {
  const s = make();
  s.enterRoom('counterweight');
  stand(s, 0, C.latch.x, 350);
  stand(s, 1, C.winch.x);
  tick(s, 3, () => [idle(), held()]);
  assert.equal(s.counterweight.done, false);
  press(s, 0);
  assert.equal(s.counterweight.remote, true);
  tick(s, 3.4);
  assert.equal(s.counterweight.liftY, 565);
  stand(s, 1, 450, 565);
  tick(s, 4, () => [held(), idle()]);
  assert.equal(s.counterweight.done, true);
  assert.equal(s.players[1].y + s.players[1].h, 350);
  assert.equal(roomDoor('counterweight').y + 120, 350);
  assert.equal(roomDoor('solar').y + 120, 160);
});

test('staff pickup is role restricted; real projectiles need a correctly anchored mirror', () => {
  const s = make();
  s.enterRoom('solar');
  stand(s, 1, 120);
  press(s, 1);
  assert.equal(s.staff.owner, null);
  stand(s, 0, 120);
  press(s, 0);
  assert.equal(s.weaponOwner, 0);
  stand(s, 0, 525, 340);
  s.players[0].facing = 1;
  stand(s, 1, 420, 400);
  shoot(s);
  assert.equal(s.solar.matched, 0);
  assert.ok(s.solar.flareUntil > s.time);
  press(s, 1);
  press(s, 1);
  assert.equal(s.solar.orientation, 2);
  tick(s, 0.5, () => [idle(), held()]);
  s.update(DT, [{ ...idle(), shoot: true }, held()]);
  assert.ok(s.staff.shots.length > 0);
  assert.equal(s.solar.matched, 0);
  tick(s, 0.2, () => [idle(), held()]);
  assert.equal(s.solar.matched, 1);
  assert.ok(s.solar.wardUntil > s.time);
  assert.ok(!s.solids.includes(S.gates[0]));
});

test('one player cannot activate a crystal without the assigned mirror operator', () => {
  const s = make();
  s.enterRoom('solar');
  s.staff.owner = 0;
  stand(s, 0, 550, 340);
  stand(s, 1, 90);
  s.solar.orientation = 2;
  shoot(s);
  assert.equal(s.solar.matched, 0);
  assert.equal(s.solar.done, false);
});

test('trap states share geometry; focus and wards park hazards, warnings precede spikes and stone', () => {
  const base = { done: false, focused: false, flareUntil: 0, wardUntil: 0, shutterOpen: true };
  assert.equal(trapState(2.6, base).warning, true);
  assert.equal(trapState(3.2, base).spikes, true);
  assert.equal(trapState(3.2, { ...base, focused: true }).spikes, false);
  assert.equal(
    trapState(3.2, { ...base, flareUntil: 4.7 }).spikes,
    false,
    'wrong action starts with a warning',
  );
  assert.equal(trapState(3.0, base).stoneWarning, true);
  assert.ok(trapState(4, base).stone);
  const safe = trapState(4, { ...base, wardUntil: 9 });
  assert.equal(safe.stone, null);
  assert.equal(safe.block, null);
  assert.equal(safe.saw.y, 110);
  assert.equal(trapState(4, { ...base, done: true }).spikes, false);
});

test('a saw costs one health with local respawn/immunity; exhaustion preserves session and clears state', () => {
  const s = make();
  s.enterRoom('counterweight');
  s.session.gems.blue = true;
  s.time = 1;
  const saw = gallerySaw(s.time);
  stand(s, 0, saw.x - 10, 350);
  s.update(DT, [idle(), idle()]);
  assert.equal(s.health[0].value, 3);
  assert.ok(s.respawns[0].active);
  s.hurt(0);
  assert.equal(s.health[0].value, 3);
  tick(s, 2.1);
  s.health[0].value = 1;
  s.hurt(0);
  assert.equal(s.room, 'exterior');
  assert.equal(s.session.gems.blue, true);
  assert.equal(s.staff.owner, null);
});

test('solar damage returns to a lower completed landing, with earlier seals preserved', () => {
  const s = make();
  s.enterRoom('solar');
  s.solar.matched = 2;
  stand(s, 0, 720);
  s.hurt(0);
  assert.equal(s.players[0].y + s.players[0].h, 280);
  assert.equal(s.solar.matched, 2);
});

test('hidden route needs an anchored relief and an actual staff hit; returning preserves the upper landing', () => {
  const s = make();
  s.enterRoom('solar');
  s.solar.done = true;
  s.solar.matched = 3;
  s.staff.owner = 0;
  stand(s, 0, 980, 160);
  stand(s, 1, G.crack.x, 160);
  s.players[0].facing = 1;
  shoot(s, 0.3);
  assert.equal(s.secret.discovered, false);
  tick(s, 1.1, () => [idle(), held()]);
  shoot(s, 0.6);
  tick(s, 1.1);
  assert.equal(s.room, 'secret');
  assert.equal(s.secret.discovered, true);
  stand(s, 0, 35);
  stand(s, 1, 60);
  tick(s, 1.3, () => [held(), held()]);
  assert.equal(s.room, 'solar');
  assert.equal(s.players[0].y + s.players[0].h, 160);
});

test('secret staff code and active coffin operator are required before the diamond appears', () => {
  const s = make();
  s.enterRoom('secret');
  s.staff.owner = 0;
  stand(s, 0, 700, 400);
  s.players[0].facing = 1;
  stand(s, 1, G.wheel.x);
  tick(s, 1.1, () => [idle(), held()]);
  shoot(s);
  assert.equal(s.secret.matched, 0);
  press(s, 1);
  shoot(s);
  assert.equal(s.secret.matched, 1);
  press(s, 1);
  shoot(s, 0.9);
  assert.equal(s.secret.matched, 2);
  stand(s, 0, G.gem.x, 400);
  tick(s, 1.2, () => [held(), idle()]);
  assert.equal(s.secret.done, false);
  tick(s, 2.3, () => [held(), held()]);
  assert.equal(s.secret.done, true);
  tick(s, 1.3, () => [idle(), held()]);
  assert.equal(s.session.gems.gold, true);
});

for (const all of [false, true])
  test('portal route ' + (all ? 'alternate' : 'regular') + ' preserves gem progress', () => {
    const s = make();
    s.enterRoom('chamber');
    if (all) s.session.gems = { blue: true, green: true, gold: true };
    if (all) {
      stand(s, 0, CHAMBER.contacts[0].x);
      stand(s, 1, CHAMBER.contacts[1].x);
      tick(s, 3.7, () => [held(), held()]);
      assert.ok(s.chamber.unlockedAt !== null);
    }
    const portal = CHAMBER[all ? 'alternate' : 'regular'];
    stand(s, 0, portal.x);
    stand(s, 1, portal.x + 25);
    tick(s, 2.3, () => [held(), held()]);
    assert.equal(s.complete, true);
    assert.equal(s.destination.level, all ? 5 : 2);
  });

test('external destinations remain configurable and receive a detached progress snapshot', () => {
  const session = createSessionState();
  session.gems.gold = true;
  const result = destinationFor('regular', session);
  session.gems.gold = false;
  assert.equal(result.gems.gold, true);
  assert.throws(() => destinationFor('missing', session), /Unknown exit/);
});
