import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage3 } from '../src/stages/stage03/stage03.js';
import { StageManager, AVAILABLE_STAGES } from '../src/core/stageManager.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { createSessionState } from '../src/core/gameState.js';
import { setPlayerScale } from '../src/stages/stage02/gate/forgottenGate.js';
import {
  COUNTERWEIGHT as C,
  SOLAR as S,
  SECRET as G,
  door,
} from '../src/stages/stage03/stage03Layout.js';
import { CHAMBER } from '../src/stages/stage03/diamondChamber.js';
import { trapState } from '../src/stages/stage03/pyramidTraps.js';
import { destinationFor } from '../src/stages/stage03/stage03Transitions.js';
import { getStageBriefing } from '../src/ui/stageBriefings.js';
import { egyptIntroView, destinationView } from '../src/ui/screens/egyptIntroScreen.js';
import { idle } from '../test-support/stage.js';
import { tick, walk, jump, stand, held, DT } from '../test-support/stage3Pilot.js';
const make = () => new Stage3(CHARACTERS.slice(0, 2));
const press = (s, id) => {
  const a = [idle(), idle()];
  a[id] = { ...held(), interact: true };
  s.update(DT, a);
};

test('stage chain retains characters and all gems, with a matching introduction', () => {
  const m = new StageManager();
  assert.deepEqual(AVAILABLE_STAGES, [1, 2, 3]);
  m.load(1, CHARACTERS.slice(2, 4));
  m.session.gems.blue = true;
  const two = m.load(2, CHARACTERS.slice(2, 4));
  two.session.gems.green = true;
  const three = m.load(3, CHARACTERS.slice(2, 4));
  assert.equal(three.session, two.session);
  assert.deepEqual(three.session.gems, { blue: true, green: true, gold: false });
  assert.equal(three.players[0].character, CHARACTERS[2]);
  assert.equal(getStageBriefing(3).players[0].role, 'Spirit of Agility');
  assert.match(egyptIntroView(), /start-stage-3/);
});

test('entrance requires both assigned contacts and then both players walking through the doorway', () => {
  const s = make();
  stand(s, 0, 912);
  stand(s, 1, 1027);
  tick(s, 1.3, () => [held(), idle()]);
  assert.equal(s.entranceOpen, false);
  tick(s, 0.6, () => [held(), held()]);
  tick(s, 0.1);
  assert.equal(s.entryHold, 0);
  tick(s, 1.1, () => [held(), held()]);
  assert.equal(s.entranceOpen, true);
  walk(s, 0, door.x);
  assert.equal(s.transition, null);
  tick(s, 0.5, () => [idle(), { ...idle(), move: 1 }]);
  tick(s, 1.1);
  assert.equal(s.room, 'counterweight');
});

test('counterweight has a physical ride, an impassable full-size tunnel and sustained two-role latch', () => {
  const s = make();
  s.enterRoom('counterweight');
  walk(s, 0, 390);
  jump(s, 0, 450);
  walk(s, 1, C.winch.x);
  tick(s, 3, () => [idle(), held()]);
  assert.equal(s.players[0].y + s.players[0].h, 350);
  walk(s, 0, 615, held());
  // Full-size crouching still cannot fit the 26px slot.
  tick(s, 1, () => [{ ...idle(), move: 1, crouch: true }, held()]);
  assert.ok(s.players[0].x + s.players[0].w <= C.tunnel.x + 0.01);
  walk(s, 0, 572, held());
  s.update(DT, [{ ...idle(), interact: true }, held()]);
  assert.equal(s.players[0].sizeScale, 0.4);
  walk(s, 0, C.latch.x, held());
  tick(s, 1.2, () => [held(), idle()]);
  assert.equal(s.counterweight.done, false);
  tick(s, 3.2, () => [held(), held()]);
  assert.equal(s.counterweight.done, true);
  assert.ok(Number.isFinite(s.taskTimes[1]));
});

test('solar platform route is reachable; reading and dial entry require different players', () => {
  const s = make();
  s.enterRoom('solar');
  walk(s, 0, 170);
  jump(s, 0, 218);
  assert.equal(s.players[0].y + s.players[0].h, 520);
  jump(s, 0, 308);
  assert.equal(s.players[0].y + s.players[0].h, 460);
  jump(s, 0, 420);
  assert.equal(s.players[0].y + s.players[0].h, 400);
  stand(s, 1, S.dials[2].x);
  press(s, 1);
  assert.equal(s.solar.matched, 0);
  stand(s, 1, S.shutter.x);
  press(s, 1);
  assert.equal(s.solar.shutterOpen, true);
  for (const symbol of S.code) {
    stand(s, 1, S.dials.find((d) => d.symbol === symbol).x);
    s.update(DT, [held(), { ...held(), interact: true }]);
  }
  assert.equal(s.solar.done, true);
  assert.ok(Number.isFinite(s.taskTimes[2]));
  assert.equal(trapState(3.9, s.solar).spikes, false);
});

test('wrong solar code resets progress; warnings precede spikes and stone, focus suppresses spikes', () => {
  const s = make();
  s.enterRoom('solar');
  s.solar.shutterOpen = true;
  stand(s, 0, S.reader.x, 400);
  stand(s, 1, S.dials[0].x);
  s.update(DT, [held(), { ...held(), interact: true }]);
  assert.equal(s.solar.matched, 0);
  assert.ok(s.solar.flareUntil > s.time);
  assert.equal(
    trapState(2.6, { shutterOpen: true, done: false, focused: false, flareUntil: 0 }).warning,
    true,
  );
  assert.equal(
    trapState(3.2, { shutterOpen: true, done: false, focused: false, flareUntil: 0 }).spikes,
    true,
  );
  assert.equal(
    trapState(3.2, { shutterOpen: true, done: false, focused: true, flareUntil: 0 }).spikes,
    false,
  );
  assert.equal(
    trapState(3, { shutterOpen: true, done: false, focused: true, flareUntil: 0 }).stoneWarning,
    true,
  );
  assert.ok(trapState(4, { shutterOpen: true, done: false, focused: true, flareUntil: 0 }).stone);
});

test('trap damage respawns locally with immunity; exhaustion clears stage state and preserves session gems', () => {
  const s = make();
  s.enterRoom('solar');
  s.session.gems.blue = true;
  s.time = 3.2;
  stand(s, 1, 650);
  s.update(DT, [idle(), idle()]);
  assert.equal(s.health[1].value, 3);
  assert.ok(s.respawns[1].active);
  s.hurt(1);
  assert.equal(s.health[1].value, 3);
  tick(s, 2.1);
  s.health[1].value = 1;
  s.exitAnimation = { t: 0, duration: 1 };
  s.destination = { level: 5 };
  s.hurt(1);
  assert.equal(s.room, 'exterior');
  assert.equal(s.exitAnimation, null);
  assert.equal(s.destination, null);
  assert.equal(s.session.gems.blue, true);
  assert.equal(s.health[1].value, 4);
});

test('secret discovery needs exposed relief and small Agility; coffin reward needs the active partner', () => {
  const s = make();
  s.enterRoom('counterweight');
  s.counterweight.done = true;
  stand(s, 1, G.crack.x);
  stand(s, 0, G.seal.x);
  tick(s, 1.8, () => [held(), held()]);
  assert.equal(s.transition, null);
  setPlayerScale(s.players[0], 0.4);
  tick(s, 1.8, () => [held(), held()]);
  tick(s, 1.1);
  assert.equal(s.room, 'secret');
  stand(s, 0, G.gem.x);
  setPlayerScale(s.players[0], 0.4);
  tick(s, 1.2, () => [held(), idle()]);
  assert.equal(s.gemFlight, null);
  stand(s, 1, G.wheel.x);
  tick(s, 2.3, () => [held(), held()]);
  assert.equal(s.secret.done, true);
  assert.ok(s.gemFlight);
  tick(s, 1.3, () => [idle(), held()]);
  assert.equal(s.session.gems.gold, true);
  const session = s.session;
  s.reset();
  assert.equal(s.session, session);
  assert.equal(s.secret.done, true);
});

test('secret room route is physically traversable through arch and lifted coffin', () => {
  const s = make();
  s.enterRoom('secret');
  stand(s, 1, G.wheel.x);
  walk(s, 0, G.rune.x, held());
  s.update(DT, [{ ...idle(), interact: true }, held()]);
  assert.equal(s.players[0].sizeScale, 0.4);
  walk(s, 0, G.gem.x, held());
  tick(s, 1.2, () => [held(), held()]);
  assert.equal(s.secret.done, true);
  walk(s, 0, 100, held());
  assert.ok(s.players[0].x < 150);
});

test('regular portal works with no diamonds and requires both at the same portal', () => {
  const s = make();
  s.enterRoom('chamber');
  stand(s, 0, CHAMBER.regular.x);
  stand(s, 1, CHAMBER.alternate.x);
  tick(s, 1.2, () => [held(), held()]);
  assert.equal(s.exitAnimation, null);
  stand(s, 1, CHAMBER.regular.x + 20);
  tick(s, 2.2, () => [held(), held()]);
  assert.equal(s.complete, true);
  assert.equal(s.destination.level, 2);
  assert.equal(s.chamber.unlockedAt, null);
});

test('alternate portal needs all diamonds, two distinct contacts, then a completed opening animation', () => {
  const s = make();
  s.enterRoom('chamber');
  s.session.gems = { blue: true, green: true, gold: true };
  stand(s, 0, CHAMBER.contacts[0].x);
  stand(s, 1, CHAMBER.contacts[0].x);
  tick(s, 2.2, () => [held(), held()]);
  assert.equal(s.chamber.unlockedAt, null);
  stand(s, 1, CHAMBER.contacts[1].x);
  tick(s, 2.2, () => [held(), held()]);
  assert.ok(s.chamber.unlockedAt !== null);
  tick(s, 1.6);
  stand(s, 0, CHAMBER.alternate.x);
  stand(s, 1, CHAMBER.alternate.x + 25);
  tick(s, 2.2, () => [held(), held()]);
  assert.equal(s.complete, true);
  assert.equal(s.destination.level, 5);
  assert.deepEqual(s.destination.gems, { blue: true, green: true, gold: true });
  assert.match(destinationView(s.destination), /Level 5/);
});

test('external handoff uses configured callbacks and a detached progress snapshot', async () => {
  const session = createSessionState();
  session.gems.gold = true;
  let received;
  const routes = {
    alternate: {
      level: 5,
      label: 'Ancient Egypt',
      enter: async (state) => {
        received = state;
      },
    },
  };
  const destination = destinationFor('alternate', session, routes);
  await destination.enter({ level: destination.level, gems: destination.gems });
  assert.equal(received.level, 5);
  session.gems.gold = false;
  assert.equal(received.gems.gold, true);
  assert.throws(() => destinationFor('unknown', session), /Unknown exit/);
});

test('a late wrong answer always warns before damage, even during the normal spike phase', () => {
  const s = make();
  s.enterRoom('solar');
  s.time = 3.2;
  s.solar.shutterOpen = true;
  stand(s, 0, S.reader.x, 400);
  stand(s, 1, S.dials[0].x);
  s.update(DT, [held(), { ...held(), interact: true }]);
  assert.equal(s.health[1].value, 4);
  assert.equal(trapState(s.time, s.solar).warning, true);
  assert.equal(trapState(s.time, s.solar).spikes, false);
});

test('an already discovered secret remains re-enterable after returning at normal size', () => {
  const s = make();
  s.counterweight.done = true;
  s.secret.discovered = true;
  s.enterRoom('counterweight');
  stand(s, 0, G.seal.x);
  stand(s, 1, G.crack.x);
  tick(s, 1.8, () => [held(), held()]);
  tick(s, 1.1);
  assert.equal(s.room, 'secret');
});
