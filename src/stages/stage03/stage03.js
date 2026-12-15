import { Player } from '../../entities/player/createPlayer.js';
import { createSessionState } from '../../core/gameState.js';
import { drawHealth } from '../../ui/components/healthPortrait.js';
import { WORLD, floor, ROOMS, roomSolids, door } from './stage03Layout.js';
import { PortalOpening } from '../stage01/portalOpening.js';
import { inReach } from '../stage02/gate/forgottenGate.js';
import { drawEgypt } from './stage03View.js';

export class Stage3 {
  id = 3;
  constructor(characters, _random, session = createSessionState()) {
    this.session = session;
    this.time = 0;
    this.room = 'exterior';
    this.complete = false;
    this.entryHold = 0;
    this.entranceOpen = false;
    this.solids = [floor];
    this.players = characters.map((character, id) => new Player(id, character,
      { x: 120 + id * 75, y: WORLD.ground - 56 }, { jumpSpeed: 500 }));
    this.health = characters.map(() => ({ value: 4, max: 4, invulnerable: 0 }));
  }
  update(dt, inputs) {
    this.time += dt;
    if(this.transition) {
      this.transition.t += dt;
      if(this.transition.t >= .5 && !this.transition.switched) {this.enterRoom(this.transition.room);this.transition.switched=true;}
      if(this.transition.t>=1) this.transition=null;
      return;
    }
    this.players.forEach((p, id) => p.update(inputs[id], dt, this.solids, WORLD.width));
    if(this.room==='exterior' && !this.entranceOpen) {
      const together = this.players.every((p,id)=> p.grounded && p.x+p.w/2>=900+id*115 && p.x+p.w/2<=948+id*115 && inputs[id].interactHeld);
      this.entryHold = together ? Math.min(1,this.entryHold+dt) : 0;
      if(this.entryHold>=1) this.entranceOpen=true;
    }
    if(this.room==='exterior' && this.entranceOpen && this.players.every(p=>inReach(p,door))) this.goTo('counterweight');
  }
  enterRoom(room) {
    if(!ROOMS.includes(room)) throw new Error(`Unknown pyramid room: ${room}`);
    this.room=room;
    this.solids=roomSolids(room);
    this.players.forEach((p,id)=>Object.assign(p,{x:80+id*65,y:580-p.h,vx:0,vy:0,grounded:true}));
  }
  goTo(room) { this.transition ??= {room,t:0,switched:false}; }
  reset() {
    Object.assign(this,new Stage3(this.players.map(p=>p.character),undefined,this.session));
    this.opening=new PortalOpening();
  }
  draw(ctx) {
    drawEgypt(ctx, this);
    this.players.forEach(p => p.draw(ctx));
    drawHealth(ctx, this);
    if(this.transition) {ctx.fillStyle=`rgba(10,8,7,${Math.sin(Math.PI*this.transition.t)})`;ctx.fillRect(0,0,1200,660);}
  }
}
