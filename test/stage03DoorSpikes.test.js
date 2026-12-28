import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage3 } from '../src/stages/stage03/stage03.js';
import { CHARACTERS } from '../src/entities/player/characters.js';
import { DOOR_SPIKES, SpikeDeath } from '../src/stages/stage03/doorSpikeTrap.js';
const stage = () => {
  const s = new Stage3(CHARACTERS.slice(0, 2));
  s.devSkip('lower');
  s.scales.done = true;
  s.scales.gateProgress = 1;
  Object.assign(s.players[1], { x: 1720, y: 2336 - s.players[1].h, grounded: true });
  return s;
};
const tick = (s, n) => {
  for (let i = 0; i < n; i++) s.update(1 / 120, [{}, {}]);
};
test('falling right of the upper landing springs spikes and costs exactly one health point', () => {
  const s = stage(),
    p = s.players[0];
  Object.assign(p, { x: 1870, y: 2500 - p.h, grounded: false, vy: 350 });
  tick(s, 60);
  assert.equal(s.health[0].value, 3);
  assert.ok(s.respawns[0] instanceof SpikeDeath);
  assert.ok(s.respawns[0].active);
  assert.equal(p.x, 1870, 'death is shown at the trap before teleporting');
  assert.ok(s.doorSpikes.remaining > 0);
  tick(s, 180);
  const other = s.players[1];
  assert.equal(s.health[0].value, 3);
  assert.equal(p.y + p.h, other.y + other.h);
  assert.ok(Math.abs(p.x - other.x) < 100);
  assert.ok(p.x + p.w <= other.x || p.x >= other.x + other.w);
  assert.ok(s.health[0].invulnerable > 0);
});
test('the landing and the rest of the ground are safe; invulnerability prevents repeated damage', () => {
  const s = stage(),
    p = s.players[0];
  Object.assign(p, { x: 1820, y: 2336 - p.h, grounded: true });
  tick(s, 40);
  assert.equal(s.health[0].value, 4);
  Object.assign(p, { x: 1400, y: 2600 - p.h, grounded: true });
  tick(s, 40);
  assert.equal(s.health[0].value, 4);
  Object.assign(p, { x: 1870, y: 2600 - p.h, grounded: true });
  s.health[0].invulnerable = 1;
  tick(s, 30);
  assert.equal(s.health[0].value, 4);
  tick(s, 100);
  assert.equal(s.health[0].value, 3);
});
test('final health plays death before resetting and preserves the existing diamond session', () => {
  const s = stage(),
    p = s.players[0];
  s.session.gems.blue = true;
  s.health[0].value = 1;
  Object.assign(p, { x: 1870, y: 2600 - p.h, grounded: true });
  tick(s, 1);
  assert.equal(s.health[0].value, 0);
  assert.ok(s.respawns[0] instanceof SpikeDeath);
  tick(s, 120);
  assert.equal(s.health[0].value, 4);
  assert.equal(s.scene, 'exterior');
  assert.equal(s.scales.done, false);
  assert.equal(s.doorSpikes.remaining, 0);
  assert.equal(s.session.gems.blue, true);
});
test('hidden spikes are inactive outside the completed Anubis route and lower after firing', () => {
  const s = stage(),
    p = s.players[0];
  s.scales.done = false;
  Object.assign(p, { x: DOOR_SPIKES.x + 10, y: 2600 - p.h, grounded: true });
  tick(s, 30);
  assert.equal(s.health[0].value, 4);
  assert.equal(s.doorSpikes.remaining, 0);
  s.scales.done = true;
  tick(s, 1);
  assert.equal(s.health[0].value, 3);
  tick(s, 360);
  assert.equal(s.doorSpikes.remaining, 0);
});

test('the entire ground below the stairs triggers tall spikes and the victim cries out', () => {
  for (const x of [1480, 1600, 1750, 1870]) {
    const s = stage(),
      p = s.players[0];
    Object.assign(p, { x, y: 2600 - p.h, grounded: true });
    tick(s, 1);
    assert.equal(s.health[0].value, 3);
    assert.equal(s.talk.id, 0);
    assert.equal(s.talk.text, 'Auuuuu!');
  }
  assert.ok(DOOR_SPIKES.height >= 56);
});
test('the trap renders absolutely nothing before activation and after retracting', () => {
  const s = stage();
  const untouched = new Proxy(
    {},
    {
      get() {
        throw Error('Hidden trap tried to draw');
      },
    },
  );
  assert.doesNotThrow(() => s.doorSpikes.draw(untouched));
  s.doorSpikes.remaining = 0.1;
  s.doorSpikes.update(0.2, s);
  assert.doesNotThrow(() => s.doorSpikes.draw(untouched));
});
