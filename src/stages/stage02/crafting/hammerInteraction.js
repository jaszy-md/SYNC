import { HITS_REQUIRED, nailHead } from './craftingConfig.js';

export function swingHammer(hammer, point, timestamp, nails) {
  const previous = hammer.previous;
  hammer.x = point.x;
  hammer.y = point.y;
  hammer.previous = { ...point, timestamp };
  for (const nail of nails) if (point.y <= nailHead(nail) - 24) nail.armed = true;
  if (!previous) return null;
  const dt = (timestamp - previous.timestamp) / 1000;
  const dy = point.y - previous.y;
  hammer.angle = Math.max(-0.65, Math.min(0.65, dy / 55));
  if (dt <= 0 || dt > 0.16 || dy / dt < 110 || dy <= 0) return null;
  for (const nail of nails) {
    if (!nail.armed || nail.hits >= HITS_REQUIRED) continue;
    const head = nailHead(nail);
    if (previous.y > head - 4 || point.y < head - 4) continue;
    const t = Math.max(0, Math.min(1, (head - 4 - previous.y) / dy));
    const x = previous.x + (point.x - previous.x) * t;
    if (Math.abs(x - nail.target.x) > 21) continue;
    nail.hits++;
    nail.armed = false;
    nail.feedback = 0.28;
    // One sweep is one hit, even when two holes are close together.
    for (const other of nails) other.armed = false;
    hammer.angle = 0.58;
    return nail;
  }
  return null;
}
