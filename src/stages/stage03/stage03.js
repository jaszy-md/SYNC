import { Player } from '../../entities/player/createPlayer.js';
import { createSessionState } from '../../core/gameState.js';
import { drawHealth } from '../../ui/components/healthPortrait.js';
import { WORLD, floor, ROOMS, roomSolids, door, COUNTERWEIGHT as C } from './stage03Layout.js';
import { PortalOpening } from '../stage01/portalOpening.js';
import { inReach, setPlayerScale, sizedRect } from '../stage02/gate/forgottenGate.js';
import { overlaps } from '../../core/physics/collision.js';
import { CounterweightPuzzle } from './pyramidPuzzles.js';
import { drawTaskBanner, taskLabel } from '../../ui/components/taskBanner.js';
import { drawControlHints } from '../../ui/controlHints.js';
import { drawSpeechBubble } from '../../ui/components/speechBubble.js';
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
    this.counterweight = new CounterweightPuzzle();
    this.taskTimes = {};
    this.talk = null;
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
    if(this.room==='counterweight') {
      const p=this.players[0];
      if(inputs[0].interact && inReach(p,C.rune)) {
        const scale=p.sizeScale===.4?1:.4;
        if(!this.solids.some(s=>overlaps(sizedRect(p,scale),s))) setPlayerScale(p,scale);
      }
      this.counterweight.update(dt,this,inputs);
      this.solids=roomSolids(this.room,this.counterweight.liftY);
    }
    this.players.forEach((p, id) => p.update(inputs[id], dt, this.solids, WORLD.width));
    if(this.room==='exterior' && !this.entranceOpen) {
      const together = this.players.every((p,id)=> p.grounded && p.x+p.w/2>=900+id*115 && p.x+p.w/2<=948+id*115 && inputs[id].interactHeld);
      this.entryHold = together ? Math.min(1,this.entryHold+dt) : 0;
      if(this.entryHold>=1) this.entranceOpen=true;
    }
    if(this.room==='exterior' && this.entranceOpen && this.players.every(p=>inReach(p,door))) this.goTo('counterweight');
    if(this.room==='counterweight' && this.counterweight.done && this.players.every(p=>inReach(p,door))) this.goTo('solar');
  }
  enterRoom(room) {
    if(!ROOMS.includes(room)) throw new Error(`Unknown pyramid room: ${room}`);
    this.room=room;
    this.players.forEach(p=>{if(p.sizeScale) setPlayerScale(p,1);});
    this.solids=roomSolids(room);
    this.players.forEach((p,id)=>Object.assign(p,{x:80+id*65,y:580-p.h,vx:0,vy:0,grounded:true}));
  }
  goTo(room) { this.transition ??= {room,t:0,switched:false}; }
  taskCompleted(n) { this.taskTimes[n]=this.time; }
  say(id,text) {this.talk={id,text,until:this.time+4};}
  getHintMessage() {
    if(this.room==='exterior') return 'De twee tekens in het zand horen bij jullie krachten. Houd allebei interactie vast op je eigen teken. Loop daarna samen de donkere ingang in.';
    if(this.room==='counterweight') return 'Strength houdt het zware wiel vast. Agility rijdt mee op de lift, krimpt bij het blauwe oog en kruipt door de smalle spleet. Houd achter de spleet de grendel vast terwijl Strength blijft draaien. Daarna kunnen jullie samen verder.';
    return 'Onderzoek de oude mechanismen samen.';
  }
  reset() {
    Object.assign(this,new Stage3(this.players.map(p=>p.character),undefined,this.session));
    this.opening=new PortalOpening();
  }
  draw(ctx, debug=false, bindings=[]) {
    drawEgypt(ctx, this);
    this.players.forEach(p => p.draw(ctx));
    drawHealth(ctx, this);
    for(const [n,at] of Object.entries(this.taskTimes)) drawTaskBanner(ctx,{title:taskLabel(n),subtitle:'COMPLETE!'},this.time-at,1200);
    const targets=this.room==='counterweight'?[C.rune,C.latch,C.winch]:[];
    drawControlHints(ctx,this,this.players.flatMap(p=>targets.filter(t=>inReach(p,t)).map(t=>({player:p,object:t,binding:bindings[p.id]??{label:p.id?'Enter':'E'}}))));
    if(this.talk?.until>this.time) drawSpeechBubble(ctx,this.players[this.talk.id],this.talk.text,Math.min(1,this.talk.until-this.time),WORLD,{pointer:true});
    if(debug) {ctx.strokeStyle='#ff7590';this.solids.forEach(s=>ctx.strokeRect(s.x,s.y,s.w,s.h));}
    if(this.transition) {ctx.fillStyle=`rgba(10,8,7,${Math.sin(Math.PI*this.transition.t)})`;ctx.fillRect(0,0,1200,660);}
  }
}
