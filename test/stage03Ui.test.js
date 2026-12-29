import test from 'node:test';
import assert from 'node:assert/strict';
import { installUiDom } from '../test-support/uiDom.js';
import { createUI } from '../src/ui/ui.js';
import { GameState, State } from '../src/core/gameState.js';

function setup(t, stage = { id: 3 }) {
  const dom = installUiDom(t);
  let ui;
  const state = new GameState(() => ui.render());
  ui = createUI({
    state,
    input: { assignments: [null, null], clear() {} },
    selected: [0, 1],
    createBackground: () => ({ setView() {} }),
    getStage: () => stage,
    resume: () => state.set(State.PLAYING),
    homepageMusic: {
      setActive() {},
      subscribe() {
        return () => {};
      },
    },
  });
  return { ...dom, ui, state };
}
const flush = () => new Promise((resolve) => setImmediate(resolve));

test('Egypt controls assign the staff to the Ancient Knowledge role for keyboard and controller', (t) => {
  const app = setup(t, { id: 3, weaponOwner: 0 });
  app.state.set(State.PAUSED);
  app.click('controls');
  assert.match(app.screen.innerHTML, /Ancient Knowledge/);
  assert.match(app.screen.innerHTML, /Schieten \(zonnestaf\)/);
  assert.doesNotMatch(app.screen.innerHTML, /Explorer|Energy Blaster/);
  app.click('tab-gamepad');
  assert.match(app.screen.innerHTML, /RT \/ R2 \/ ZR/);
  assert.match(app.screen.innerHTML, /stick omlaag/);
  assert.doesNotMatch(app.screen.innerHTML, /LB|L1/);
});

test('pause autoplay button starts and stops the stage driver and resumes play', (t) => {
  let starts = 0,
    stops = 0;
  const stage = {
    id: 3,
    autoplay: null,
    startAutoplay() {
      starts++;
      this.autoplay = { active: true };
    },
    stopAutoplay() {
      stops++;
      this.autoplay = null;
    },
  };
  const app = setup(t, stage);
  app.state.set(State.PAUSED);
  app.click('autoplay');
  assert.equal(starts, 1);
  assert.equal(app.state.current, State.PLAYING);
  app.state.set(State.PAUSED);
  assert.match(app.screen.innerHTML, /Autoplay stoppen/);
  app.click('autoplay');
  assert.equal(stops, 1);
  assert.equal(app.state.current, State.PLAYING);
});

test('destination screen preserves the route and can retry a failed external callback', async (t) => {
  const app = setup(t);
  let calls = 0,
    received;
  const destination = {
    level: 5,
    route: 'alternate',
    gems: { blue: true, green: true, gold: true },
    enter: async (state) => {
      received = state;
      if (++calls === 1) throw new Error('Host unavailable');
    },
  };
  app.ui.prepareDestination(destination);
  assert.equal(app.state.current, State.STAGE_COMPLETE);
  app.click('enter-destination');
  await flush();
  assert.equal(app.document.getElementById('enter-destination').disabled, false);
  assert.match(app.document.getElementById('destination-status').textContent, /Probeer opnieuw/);
  app.click('enter-destination');
  await flush();
  assert.equal(calls, 2);
  assert.equal(received.level, 5);
  assert.notEqual(received.gems, destination.gems);
});

test('leaving the completion screen while a host callback fails is safe', async (t) => {
  const app = setup(t);
  let reject;
  app.ui.prepareDestination({
    level: 2,
    route: 'regular',
    gems: {},
    enter: () =>
      new Promise((_, r) => {
        reject = r;
      }),
  });
  app.click('enter-destination');
  app.click('main-menu');
  reject(new Error('Unavailable'));
  await flush();
  assert.equal(app.state.current, State.MENU);
});
