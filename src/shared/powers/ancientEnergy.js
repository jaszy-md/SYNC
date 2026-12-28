import { INTRO_RUNES } from '../gate/gateLayout.js';

// Stage 2 powers belong to player slots, never to the chosen character.
export const AGILITY = 0;
export const STRENGTH = 1;
export const createPowers = () => ({ granted: false });

export const INTRO_TIMING = { beam: 0.9, grant: 1.9, unlock: 2.5, done: 4.5 };
const TRIGGER_RANGE = 56;
const GLOW_RANGE = 220;
const FALLBACK_TIME = 3;
const START_EXIT_X = 320;
export const INTRO_LINES = [
  [AGILITY, 'Wat gebeurt er?!'],
  [STRENGTH, 'Wow, ik voel me ineens veel sterker!', 'flex'],
  [AGILITY, 'Volgens mij kan ik mezelf verkleinen!', 'shrink'],
  // {button} is replaced by each player's own keyboard or controller interaction button.
  [AGILITY, 'Bij een blauw symbool druk ik op {button} om te krimpen.'],
  [STRENGTH, 'En met {button} verplaats ik zware dingen.'],
  [STRENGTH, 'Misschien kunnen we onze krachten gebruiken om verder te komen.'],
];

const distance = (player, rune) => Math.abs(player.x + player.w / 2 - (rune.x + rune.w / 2));

// The Ancient Jungle Energy event: runs once per stage attempt and survives respawns.
export class AncientEnergy {
  constructor() {
    this.state = 'dormant';
    this.elapsed = 0;
    this.proximity = INTRO_RUNES.map(() => 0);
  }

  update(dt, stage, onGrant) {
    if (this.state === 'done') return;
    const { players } = stage;
    this.proximity = INTRO_RUNES.map((rune, id) =>
      players[id]
        ? Math.max(0, Math.min(1, 1 - (distance(players[id], rune) - TRIGGER_RANGE) / GLOW_RANGE))
        : 0,
    );
    if (this.state === 'dormant') {
      if (
        stage.time >= FALLBACK_TIME ||
        players.some(
          (player, id) =>
            distance(player, INTRO_RUNES[id]) <= TRIGGER_RANGE || player.x > START_EXIT_X,
        )
      ) {
        this.state = 'channel';
        this.elapsed = 0;
        INTRO_LINES.forEach(([id, text, action]) => stage.say(id, text, { action }));
      }
      return;
    }
    const before = this.elapsed;
    this.elapsed += dt;
    if (before < INTRO_TIMING.grant && this.elapsed >= INTRO_TIMING.grant) onGrant();
    if (this.elapsed >= INTRO_TIMING.done) this.state = 'done';
  }
}
