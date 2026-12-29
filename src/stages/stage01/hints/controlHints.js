import { near } from '../../../core/physics/collision.js';
import { drawControlHints } from '../../../ui/controlHints.js';

const WAIT = { state: 'waiting', waitFor: 'partner' };
// The open portal only starts with both players in front of it.
const atPortal = (stage, player) =>
  stage.phase === 'EXIT' &&
  stage.door.state !== 'LOCKED' &&
  stage.exit.contains(player) &&
  near(player, stage.door, 40);

export function getStage01ControlHints(stage, bindings) {
  if (stage.complete || stage.exitAnimation) return [];
  return stage.players.flatMap((player) => {
    const binding = bindings[player.id];
    if (!binding) return [];
    const targets = [];
    const target = stage.interact(player, true);
    if (
      target &&
      typeof target === 'object' &&
      (target !== stage.hintDevice || stage.hintRequested)
    )
      targets.push(target);
    if (stage.canOperateWinch(player)) targets.push(stage.winch);
    const together = [];
    if (stage.phase === 'CHARGE')
      together.push(...stage.chargePads.filter((pad) => pad.isPressedBy(player)));
    if (atPortal(stage, player)) together.push(stage.door);
    const ready = stage.energyPuzzle.canCharge() || stage.players.every((p) => atPortal(stage, p));
    return [
      ...[...new Set(targets)].map((object) => ({ player, object, binding })),
      ...together.map((object) => ({ player, object, binding, ...(ready ? {} : WAIT) })),
    ];
  });
}

export function drawStage01ControlHints(ctx, stage, bindings) {
  drawControlHints(ctx, stage, getStage01ControlHints(stage, bindings));
}
