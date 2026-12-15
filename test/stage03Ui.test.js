import test from 'node:test';
import assert from 'node:assert/strict';
import { installUiDom } from '../test-support/uiDom.js';
import { createUI } from '../src/ui/ui.js';
import { GameState, State } from '../src/core/gameState.js';

function setup(t) {
  const dom = installUiDom(t);
  let ui;
  const state = new GameState(() => ui.render());
  ui = createUI({
    state,
    input: { assignments: [null, null], clear() {} },
    selected: [0, 1],
    createBackground: () => ({ setView() {} }),
    getStage: () => ({ id: 3 }),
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
