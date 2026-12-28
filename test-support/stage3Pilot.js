import assert from 'node:assert/strict';
import { idle } from './stage.js';
export const DT = 1 / 120;
export const held = () => ({ ...idle(), interactHeld: true });
export function tick(stage, seconds, actions = () => [idle(), idle()]) {
  for (let i = 0; i < Math.ceil(seconds / DT); i++) stage.update(DT, actions(i));
}
export function stand(stage, id, x, feet = 580) {
  const p = stage.players[id];
  Object.assign(p, { x, y: feet - p.h, vx: 0, vy: 0, grounded: true });
}
export function walk(stage, id, x, other = idle()) {
  const p = stage.players[id];
  const maxFrames = Math.ceil((Math.abs(p.x - x) / 100 + 1) / DT);
  for (let i = 0; i < maxFrames && Math.abs(p.x - x) > 1; i++) {
    const a = [idle(), idle()];
    a[1 - id] = other;
    a[id].move = Math.sign(x - p.x);
    stage.update(DT, a);
  }
  assert.ok(Math.abs(p.x - x) < 3, `player ${id} reaches ${x}, actual ${p.x}`);
}
export function jump(stage, id, x, other = idle()) {
  tick(stage, 0.9, (i) => {
    const a = [idle(), idle()];
    a[1 - id] = other;
    a[id] = {
      ...idle(),
      jump: i === 0,
      move: Math.abs(stage.players[id].x - x) > 1 ? Math.sign(x - stage.players[id].x) : 0,
    };
    return a;
  });
}
