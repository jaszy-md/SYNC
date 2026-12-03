export function partPose(part, reducedMotion = false) {
  const remaining = reducedMotion ? 0 : (part.snapRemaining ?? 0) / 0.22;
  const blend = remaining * remaining * (3 - 2 * remaining);
  return {
    ...part,
    x: part.x + ((part.snapFrom?.x ?? part.x) - part.x) * blend,
    y: part.y + ((part.snapFrom?.y ?? part.y) - part.y) * blend,
    scale: part.scale ?? 1,
  };
}
export function localPoint(point, pose) {
  const dx = (point.x - pose.x) / (pose.scale ?? 1);
  const dy = (point.y - pose.y) / (pose.scale ?? 1);
  const c = Math.cos(pose.angle ?? 0),
    s = Math.sin(pose.angle ?? 0);
  return { x: dx * c + dy * s, y: -dx * s + dy * c };
}
export function withObjectTransform(ctx, pose, draw) {
  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.angle ?? 0);
  ctx.scale(pose.scale ?? 1, pose.scale ?? 1);
  draw();
  ctx.restore();
}
