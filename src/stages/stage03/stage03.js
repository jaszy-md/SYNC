import { Player } from '../../entities/player/createPlayer.js';
import { createSessionState } from '../../core/gameState.js';
import { drawHealth } from '../../ui/components/healthPortrait.js';
import { WORLD, floor } from './stage03Layout.js';
import { drawEgypt } from './stage03View.js';

export class Stage3 {
  id = 3;
  constructor(characters, _random, session = createSessionState()) {
    this.session = session;
    this.time = 0;
    this.room = 'exterior';
    this.complete = false;
    this.solids = [floor];
    this.players = characters.map((character, id) => new Player(id, character,
      { x: 120 + id * 75, y: WORLD.ground - 56 }, { jumpSpeed: 500 }));
    this.health = characters.map(() => ({ value: 4, max: 4, invulnerable: 0 }));
  }
  update(dt, inputs) {
    this.time += dt;
    this.players.forEach((p, id) => p.update(inputs[id], dt, this.solids, WORLD.width));
  }
  draw(ctx) {
    drawEgypt(ctx, this);
    this.players.forEach(p => p.draw(ctx));
    drawHealth(ctx, this);
  }
}
