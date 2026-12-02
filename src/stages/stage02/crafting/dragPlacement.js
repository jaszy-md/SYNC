import { SNAP_DISTANCE } from './craftingConfig.js';

export function hitPart(point, part) {
  const dx = point.x - part.x,
    dy = point.y - part.y;
  const c = Math.cos(-part.angle),
    s = Math.sin(-part.angle);
  return Math.abs(dx * c - dy * s) <= part.w / 2 + 8 && Math.abs(dx * s + dy * c) <= part.h / 2 + 8;
}
export function snapPart(part, parts) {
  const targets =
    part.kind === 'nail'
      ? parts.filter((p) => p.kind === 'nail' && !p.placed).map((p) => p.target)
      : [part.target];
  const target = targets.sort(
    (a, b) => Math.hypot(part.x - a.x, part.y - a.y) - Math.hypot(part.x - b.x, part.y - b.y),
  )[0];
  const tolerance = part.kind === 'nail' ? 23 : SNAP_DISTANCE;
  if (!target || Math.hypot(part.x - target.x, part.y - target.y) > tolerance) {
    Object.assign(part, part.home);
    return false;
  }
  // Swap target ownership so each physical nail reserves exactly one empty hole.
  const other = parts.find((p) => p !== part && p.kind === 'nail' && p.target === target);
  if (other) other.target = part.target;
  part.target = target;
  part.snapFrom = { x: part.x, y: part.y };
  part.snapRemaining = 0.22;
  Object.assign(part, target, { angle: 0, placed: true, feedback: 0.35 });
  return true;
}
