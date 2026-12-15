import { moveBody } from '../../core/physics/movement.js';
const DT = 1 / 120;
function nodesFor(solids) {
  const nodes = [];
  for (const surface of solids) {
    if ((surface.h > 90 && surface.y !== 3000) || surface.y < 600) continue;
    const xs = [surface.x - 10, surface.x + surface.w - 18];
    for (let x = surface.x + 15; x < surface.x + surface.w - 25; x += 75) xs.push(x);
    for (const x of xs)
      if (x >= 0 && x <= 1172 && !nodes.some((n) => Math.abs(n.x - x) < 3 && n.y === surface.y))
        nodes.push({ x, y: surface.y, surface });
  }
  const free = (n, h) =>
    !solids.some(
      (r) => !r.surfaceY && n.x < r.x + r.w && n.x + 28 > r.x && n.y - h < r.y + r.h && n.y > r.y,
    );
  return nodes.filter((n) => free(n, 32)).map((n) => ({ ...n, low: !free(n, 56) }));
}
function travelAttempt(from, to, solids, crouch = false) {
  const jump = !crouch && (to.y < from.y || (to.surface !== from.surface && to.y === from.y));
  const height = crouch ? 32 : 56;
  const b = {
    x: from.x,
    y: from.y - height,
    w: 28,
    h: height,
    vx: 0,
    vy: jump ? -500 : 0,
    grounded: true,
  };
  const near = solids.filter(
    (r) =>
      r.x < Math.max(from.x, to.x) + 80 &&
      r.x + r.w > Math.min(from.x, to.x) - 80 &&
      r.y < Math.max(from.y, to.y) + 100 &&
      r.y + r.h > Math.min(from.y, to.y) - 120,
  );
  for (let i = 0; i < 180; i++) {
    b.vx = Math.abs(b.x - to.x) > 2 ? Math.sign(to.x - b.x) * (crouch ? 125 : 240) : 0;
    b.vy = Math.min(1000, b.vy + 1600 * DT);
    moveBody(b, DT, near);
    if (b.grounded && Math.abs(b.x - to.x) < 3 && Math.abs(b.y + height - to.y) < 2)
      return { jump, crouch };
    if (b.y > Math.max(from.y, to.y) + 200) break;
  }
  return null;
}
function canTravel(from, to, solids) {
  if (from.low && to.y < from.y) return null;
  if (from.low || to.low) return travelAttempt(from, to, solids, true);
  return (
    travelAttempt(from, to, solids) ??
    (to.y === from.y ? travelAttempt(from, to, solids, true) : null)
  );
}
function pathFor(p, goal, solids) {
  const nodes = nodesFor(solids),
    feet = p.y + p.h;
  const start = nodes
    .filter((n) => Math.abs(n.y - feet) < 4 && (p.h < 50 || !n.low))
    .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
  const end = nodes
    .filter((n) => Math.abs(n.y - goal.y) < 4)
    .sort((a, b) => Math.abs(a.x - goal.x) - Math.abs(b.x - goal.x))[0];
  if (!start || !end) return null;
  const queue = [start],
    came = new Map([[start, null]]),
    cost = new Map([[start, 0]]);
  while (queue.length) {
    queue.sort(
      (a, b) =>
        cost.get(a) +
        Math.abs(a.y - end.y) * 2 +
        Math.abs(a.x - end.x) -
        cost.get(b) -
        Math.abs(b.y - end.y) * 2 -
        Math.abs(b.x - end.x),
    );
    const n = queue.shift();
    if (n === end) {
      const path = [];
      let cur = n;
      while (cur) {
        path.unshift(cur);
        cur = came.get(cur)?.from;
      }
      path.push({ ...goal, surface: end.surface });
      return path;
    }
    for (const next of nodes) {
      const dy = next.y - n.y,
        dx = Math.abs(next.x - n.x);
      if (next === n || dy < -76 || dy > 340 || dx > (dy === 0 ? 100 : 180)) continue;
      const c = cost.get(n) + dx + Math.abs(dy) * 1.5 + 20;
      if (cost.has(next) && cost.get(next) <= c) continue;
      const edge = canTravel(n, next, solids);
      if (!edge) continue;
      cost.set(next, c);
      came.set(next, { from: n, ...edge });
      next.jump = edge.jump;
      next.crouch = edge.crouch;
      if (!queue.includes(next)) queue.push(next);
    }
  }
  return null;
}
export class PyramidNavigator {
  constructor() {
    this.routes = [null, null];
    this.arrivals = [null, null];
  }
  move(s, id, x, y, a) {
    const p = s.players[id],
      feet = p.y + p.h;
    const settled = this.arrivals[id];
    if (
      settled &&
      settled.x === x &&
      settled.y === y &&
      p.grounded &&
      Math.abs(feet - y) < 3 &&
      Math.abs(p.x - settled.px) < 14
    )
      return true;
    this.arrivals[id] = null;
    if (p.grounded && Math.abs(p.x - x) < 6 && Math.abs(feet - y) < 3) {
      this.routes[id] = null;
      this.arrivals[id] = { x, y, px: p.x };
      return true;
    }
    const key =
      x +
      ':' +
      y +
      ':' +
      s.entrance.done +
      ':' +
      s.counterweight.done +
      ':' +
      s.solar.heavy +
      ':' +
      s.solar.bridgeOpen +
      ':' +
      s.secret.bridge +
      ':' +
      s.secret.done;
    let route = this.routes[id];
    if (!route || route.key !== key || s.time - route.at > 4) {
      if (!p.grounded) {
        a[id].move = 0;
        return false;
      }
      route = { key, path: pathFor(p, { x, y }, s.solids), at: s.time, launched: false };
      this.routes[id] = route;
    }
    if (!route.path?.length) {
      a[id].move = Math.abs(p.x - x) > 3 ? Math.sign(x - p.x) : 0;
      return false;
    }
    let next = route.path[0];
    if (p.grounded && Math.abs(p.x - next.x) < 4 && Math.abs(feet - next.y) < 3) {
      route.path.shift();
      route.launched = false;
      route.at = s.time;
      next = route.path[0];
      if (!next) return false;
    }
    a[id].move = Math.abs(p.x - next.x) > 2 ? Math.sign(next.x - p.x) : 0;
    a[id].crouch = !!next.crouch;
    if (p.grounded && !route.launched && (next.y < feet - 2 || next.jump)) {
      a[id].jump = true;
      route.launched = true;
    }
    return false;
  }
}

export { nodesFor, canTravel, pathFor };
