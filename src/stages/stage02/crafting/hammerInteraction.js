import { HITS_REQUIRED } from '../../../shared/crafting/craftingConfig.js';
import {
  ASSET_GEOMETRY,
  HAMMER_MOTION as M,
  TOOL_VISUALS,
} from '../../../shared/crafting/assetConfig.js';
import {
  assetAnchor,
  nailHeadPoint,
  worldAnchor,
  hitAsset,
} from '../../../shared/crafting/assetGeometry.js';

export const STRIKE_DURATION = M.duration;
export const IMPACT_TIME = M.impactTime;
export const smooth = (t) => {
  const p = Math.max(0, Math.min(1, t));
  return p * p * (3 - 2 * p);
};
export function hammerTarget(point, nails) {
  const nearest = nails
    .map((nail) => ({
      nail,
      distance: Math.hypot(point.x - nailHeadPoint(nail).x, point.y - nailHeadPoint(nail).y),
    }))
    .filter(({ distance }) => distance <= 15)
    .sort((a, b) => a.distance - b.distance)[0]?.nail;
  return nearest?.hits < HITS_REQUIRED ? nearest : null;
}
export function hammerAnchors(w = TOOL_VISUALS.hammer.w, h = TOOL_VISUALS.hammer.h) {
  const grip = assetAnchor('hammer', ASSET_GEOMETRY.hammer.anchors.grip, w, h);
  const face = assetAnchor('hammer', ASSET_GEOMETRY.hammer.anchors.face, w, h);
  return { grip, face: { x: face.x - grip.x, y: face.y - grip.y } };
}
// Rendering uses a hand pivot; hit-testing needs the visible image centre.
export function hammerImagePose(hammer) {
  const pose = hammerPose(hammer);
  const { grip } = hammerAnchors(pose.w, pose.h);
  return { ...pose, ...worldAnchor(pose, { x: -grip.x, y: -grip.y }) };
}
export function hammerActionPoint(hammer) {
  return hammerImagePose(hammer);
}
export function hitHammer(point, hammer) {
  return hitAsset(point, hammerImagePose(hammer), 'hammer');
}
export function readyPose(nail) {
  const head = nailHeadPoint(nail),
    { face } = hammerAnchors();
  const rotated = worldAnchor({ x: 0, y: 0, angle: M.impactAngle }, face);
  return {
    x: head.x - rotated.x,
    y: head.y - rotated.y,
    angle: M.idleAngle,
    ...TOOL_VISUALS.hammer,
  };
}
export function impactPoint(pose) {
  return worldAnchor(pose, hammerAnchors(pose.w, pose.h).face);
}
export function startStrike(hammer) {
  if (
    hammer.state !== 'ready' ||
    hammer.strike ||
    !hammer.target ||
    hammer.target.hits >= HITS_REQUIRED
  )
    return false;
  hammer.strike = {
    elapsed: 0,
    impacted: false,
    justImpacted: false,
    nail: hammer.target,
    pivot: { ...hammer.pose },
  };
  hammer.state = 'wind-up';
  return true;
}
export function updateStrike(hammer, dt, onImpact) {
  const strike = hammer.strike;
  if (!strike) return false;
  strike.justImpacted = false;
  strike.elapsed = Math.min(M.duration, strike.elapsed + dt);
  hammer.state =
    strike.elapsed < M.windupEnd
      ? 'wind-up'
      : strike.elapsed < M.impactTime
        ? 'swing'
        : strike.elapsed < M.reboundEnd
          ? 'rebound'
          : 'recovery';
  if (!strike.impacted && strike.elapsed >= M.impactTime) {
    strike.impacted = true;
    strike.justImpacted = true;
    hammer.state = 'impact';
    if (strike.nail.hits < HITS_REQUIRED) onImpact(strike.nail);
  }
  if (strike.elapsed >= M.duration) {
    hammer.strike = null;
    return true;
  }
  return false;
}
export function hammerPose(hammer) {
  const strike = hammer.strike;
  if (!strike) return hammer.pose;
  const t = strike.elapsed;
  let angle;
  if (strike.justImpacted) angle = M.impactAngle;
  else if (t <= M.windupEnd)
    angle = M.idleAngle + (M.windupAngle - M.idleAngle) * smooth(t / M.windupEnd);
  else if (t <= M.impactTime) {
    const p = (t - M.windupEnd) / (M.impactTime - M.windupEnd);
    angle = M.windupAngle + (M.impactAngle - M.windupAngle) * p * p;
  } else if (t <= M.reboundEnd)
    angle =
      M.impactAngle +
      (M.reboundAngle - M.impactAngle) * smooth((t - M.impactTime) / (M.reboundEnd - M.impactTime));
  else
    angle =
      M.reboundAngle +
      (M.idleAngle - M.reboundAngle) * smooth((t - M.reboundEnd) / (M.duration - M.reboundEnd));
  return { ...strike.pivot, angle };
}
