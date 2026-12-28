import { SNAP_DISTANCE } from '../../../shared/crafting/craftingConfig.js';
import { partPose } from '../../../shared/crafting/objectTransform.js';
import { hitAsset } from '../../../shared/crafting/assetGeometry.js';

export function hitPart(point, part) {
  return hitAsset(point, partPose(part));
}
export function placementTarget(part, parts) {
  const targets =
    part.kind === 'nail'
      ? parts.filter((p) => p.kind === 'nail' && !p.placed).map((p) => p.target)
      : [part.target];
  const target = targets.sort(
    (a, b) => Math.hypot(part.x - a.x, part.y - a.y) - Math.hypot(part.x - b.x, part.y - b.y),
  )[0];
  const tolerance = part.kind === 'nail' ? 12 : SNAP_DISTANCE;
  return target && Math.hypot(part.x - target.x, part.y - target.y) <= tolerance ? target : null;
}
export function snapPart(part, parts) {
  const target = placementTarget(part, parts);
  if (!target) return false;
  // Swap target ownership so each physical nail reserves exactly one empty hole.
  const other = parts.find((p) => p !== part && p.kind === 'nail' && p.target === target);
  if (other) other.target = part.target;
  part.target = target;
  part.snapFrom = { x: part.x, y: part.y };
  part.snapRemaining = 0.22;
  Object.assign(part, target, { angle: 0, placed: true, feedback: 0.55 });
  return true;
}
