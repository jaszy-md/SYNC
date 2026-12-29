import { inReach } from '../../shared/gate/forgottenGate.js';
import { entranceHint } from './entranceHints.js';
import { ENTRANCE as E } from './foundationLayout.js';
import { ANUBIS } from './anubisConfig.js';
import { ENTRY as TOMB_ENTRY, SUMMIT } from './tomb/tombLayout.js';

// Doors, the scales, the altar and the chest only answer when both players stand there.
function needsBoth(s, target) {
  const { tomb } = s;
  return (
    [E.gate, E.innerGate, ANUBIS.interaction, TOMB_ENTRY, SUMMIT.altar, tomb.door?.rect].includes(
      target,
    ) || !!tomb.gemTargets?.includes(target)
  );
}
function canUse(s, p, target) {
  if (s.tomb.active) return s.tomb.canUse(p, target);
  if (target === E.gate || target === E.innerGate) return s.atDoor(p);
  // The same reach as the objects themselves use.
  if (target === ANUBIS.interaction) return s.scales.near(p, s);
  return inReach(p, target, target === TOMB_ENTRY ? 5 : 30);
}
export function stage3Hints(s, players, bindings) {
  return players.flatMap((player) => {
    const own = bindings[player.id] ?? { label: player.id ? 'Enter' : 'E' };
    if (s.scene === 'exterior' && !s.entrance.done) {
      const hint = entranceHint(s, player.id);
      return hint ? [{ player, binding: own, ...hint }] : [];
    }
    return s
      .interactionTargets(player.id)
      .filter((target) => canUse(s, player, target))
      .map((object) => ({
        player,
        object,
        binding: s.tomb.binding(object, own),
        // Alone at something for two: the sign to wait for the partner.
        ...(needsBoth(s, object) && !players.every((p) => canUse(s, p, object))
          ? { state: 'waiting', waitFor: 'partner' }
          : {}),
      }));
  });
}

// Something fills the picture on top of the world, so no tip may shine through it.
export const coversTips = (s) =>
  !!(
    s.panel?.visible ||
    s.panel?.opacity > 0 ||
    s.doorTransition ||
    s.entrance.failure ||
    s.tomb.pots.open ||
    s.tomb.passage ||
    s.tomb.leaving ||
    s.tomb.finale
  );
