import { playerItems } from '../../core/inventory.js';
// Host projects supply enter({ level, gems, items, route }); external levels are separate.
export const STAGE3_ROUTES = {
  regular: { level: 2, label: 'Level 2', enter: null },
  alternate: { level: 5, label: 'Level 5 · Ancient Egypt', enter: null, videoSrc: null },
};
export function destinationFor(route, session, routes = STAGE3_ROUTES) {
  if (!Object.hasOwn(routes, route)) throw new Error(`Unknown exit route: ${route}`);
  return {
    ...routes[route],
    route,
    gems: { ...session.gems },
    items: [0, 1].map((id) => playerItems(session, id)),
  };
}
