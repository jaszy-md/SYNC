import { HAMMER_STORAGE } from '../../../shared/crafting/craftingConfig.js';
import { HAMMER_MOTION as M, ASSET_GEOMETRY } from '../../../shared/crafting/assetConfig.js';
import { assetAnchor, worldAnchor } from '../../../shared/crafting/assetGeometry.js';
import { readyPose, updateStrike, hammerPose, smooth } from './hammerInteraction.js';

function rackPose() {
  const grip = assetAnchor(
    'hammer',
    ASSET_GEOMETRY.hammer.anchors.grip,
    HAMMER_STORAGE.w,
    HAMMER_STORAGE.h,
  );
  return {
    ...worldAnchor(HAMMER_STORAGE, grip),
    w: HAMMER_STORAGE.w,
    h: HAMMER_STORAGE.h,
    angle: HAMMER_STORAGE.angle,
  };
}
export function createHammer() {
  return {
    state: 'available',
    target: null,
    targetId: null,
    pose: rackPose(),
    transition: null,
    strike: null,
    get equipped() {
      return this.state !== 'available' && this.state !== 'returning';
    },
    get selected() {
      return this.equipped;
    },
  };
}
function travel(hammer, pose, duration, state) {
  hammer.transition = { from: { ...hammerPose(hammer) }, to: pose, duration, elapsed: 0 };
  hammer.strike = null;
  hammer.state = state;
}
export function aimHammer(hammer, nail, duration = M.travelTime) {
  if (!nail || nail.hits >= 3 || hammer.strike || hammer.state === 'returning') return false;
  hammer.target = nail;
  hammer.targetId = nail.id;
  travel(hammer, readyPose(nail), duration, 'moving-to-target');
  return true;
}
export function equipHammer(hammer, nails) {
  if (hammer.state !== 'available') return false;
  return aimHammer(
    hammer,
    nails.find((nail) => nail.hits < 3),
  );
}
export function returnHammer(hammer, immediate = false) {
  if (immediate) {
    Object.assign(hammer, {
      state: 'available',
      target: null,
      targetId: null,
      pose: rackPose(),
      transition: null,
      strike: null,
    });
    return;
  }
  travel(hammer, rackPose(), M.travelTime, 'returning');
}
export function advanceHammer(hammer, dt, nails, onImpact, onArrival) {
  if (hammer.transition) {
    const move = hammer.transition;
    move.elapsed = Math.min(move.duration, move.elapsed + dt);
    const t = smooth(move.elapsed / move.duration);
    for (const key of ['x', 'y', 'w', 'h', 'angle'])
      hammer.pose[key] = move.from[key] + (move.to[key] - move.from[key]) * t;
    if (move.elapsed === move.duration) {
      hammer.transition = null;
      if (hammer.state === 'returning') returnHammer(hammer, true);
      else {
        hammer.state = 'ready';
        onArrival?.(hammer.target);
      }
    }
    return;
  }
  if (updateStrike(hammer, dt, onImpact)) {
    if (hammer.target.hits === 3) {
      const next = nails.find((nail) => nail.hits < 3);
      if (next) aimHammer(hammer, next);
      else hammer.state = 'finished';
    } else aimHammer(hammer, hammer.target, M.retargetDepthTime);
  }
}
