import { overlaps } from './collision.js';

export function moveBody(body, dt, solids) {
  const previousFeet = body.y + body.h;
  const previousCenter = body.x + body.w / 2;
  const wasGrounded = body.grounded;
  const ramps = solids.filter((solid) => typeof solid.surfaceY === 'function');
  const blocks = ramps.length
    ? solids.filter((solid) => typeof solid.surfaceY !== 'function')
    : solids;
  body.x += body.vx * dt;
  const center = body.x + body.w / 2;
  const riding =
    body.vy >= 0 &&
    wasGrounded &&
    ramps.find(
      (ramp) =>
        center >= ramp.x &&
        center <= ramp.x + ramp.w &&
        (Math.abs(previousFeet - ramp.surfaceY(previousCenter)) <= 2 ||
          (Math.abs(previousFeet - ramp.surfaceY(center)) <= (ramp.stepHeight ?? 12) &&
            blocks.some(
              (s) =>
                previousCenter >= s.x &&
                previousCenter <= s.x + s.w &&
                Math.abs(previousFeet - s.y) < 1,
            ))),
    );
  if (riding) body.y = riding.surfaceY(center) - body.h;
  for (const solid of blocks)
    if (overlaps(body, solid)) {
      if (body.vx > 0) body.x = solid.x - body.w;
      else if (body.vx < 0) body.x = solid.x + solid.w;
    }
  const resolvedCenter = body.x + body.w / 2;
  body.y += body.vy * dt;
  body.grounded = false;
  for (const solid of blocks)
    if (overlaps(body, solid)) {
      if (body.vy > 0) {
        body.y = solid.y - body.h;
        body.grounded = true;
      } else if (body.vy < 0) body.y = solid.y + solid.h;
      body.vy = 0;
    }
  // One-way sloping surfaces share the same foot height as their rendered top edge.
  if (body.vy >= 0)
    for (const ramp of ramps) {
      if (resolvedCenter < ramp.x || resolvedCenter > ramp.x + ramp.w) continue;
      const top = ramp.surfaceY(resolvedCenter);
      if (
        riding === ramp ||
        (previousFeet <= top + Math.abs(body.vx * dt * (ramp.slope ?? 0)) + 0.01 &&
          body.y + body.h >= top)
      ) {
        body.y = top - body.h;
        body.vy = 0;
        body.grounded = true;
      }
    }
}
