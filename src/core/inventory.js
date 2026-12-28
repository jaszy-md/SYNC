// Items per player, shared by every stage and level through the session.
// Read them with playerItems(session, playerId) or itemOwner(session, 'sun-staff').
export const ITEMS = Object.freeze({
  'sun-staff': { label: 'Zonnestaf' },
  'relic-gauntlet': { label: 'Relikwiehandschoen' },
  blaster: { label: 'Blaster' },
  key: { label: 'Sleutel' },
  battery: { label: 'Batterij' },
  hammer: { label: 'Hamer' },
  planks: { label: 'Planken' },
  spray: { label: 'Spray' },
  brush: { label: 'Borstel' },
  diamond: { label: 'Diamant' },
});
export const createItems = () => [[], []];

const stored = (session) => (session.items ??= createItems());
export const playerItems = (session, playerId) => [...(stored(session)[playerId] ?? [])];
export function itemOwner(session, item) {
  const owner = stored(session).findIndex((items) => items.includes(item));
  return owner < 0 ? null : owner;
}
export function removeItem(session, item) {
  session.items = stored(session).map((items) => items.filter((id) => id !== item));
}
// An item has one owner: giving it to a player takes it from the other.
export function giveItem(session, playerId, item) {
  if (!Object.hasOwn(ITEMS, item)) throw new Error(`Unknown item: ${item}`);
  removeItem(session, item);
  session.items[playerId].push(item);
}

// What each player holds now: kept items first, then the tools of the running stage.
// Stage state is only read here, so the stages keep their own pick-up rules.
export function heldItems(stage) {
  const held = [0, 1].map((id) => (stage.session ? playerItems(stage.session, id) : []));
  const add = (owner, item) => {
    if (held[owner] && !held[owner].includes(item)) held[owner].push(item);
  };
  if (stage.id === 1) {
    add(stage.blaster?.owner, 'blaster');
    if (stage.cell?.state === 'CARRIED')
      add(
        stage.players.findIndex((p) => p.abilities.carryCell),
        'battery',
      );
    if (stage.door?.state === 'LOCKED') add(stage.keyCarrier, 'key');
  }
  if (stage.id === 2) {
    if (stage.crafting?.busy && stage.crafting.hammer.equipped) add(stage.crafting.owner, 'hammer');
    add(stage.plank?.carrier, 'planks');
    add(stage.maze?.key.carrier, 'key');
    add(stage.maze?.diamond.carrier, 'diamond');
    if (stage.temple?.unclog?.visible) add(0, stage.temple.unclog.tool ? 'brush' : 'spray');
  }
  return held;
}
