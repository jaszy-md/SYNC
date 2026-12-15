import { COUNTERWEIGHT as C, SOLAR as S } from './stage03Layout.js';
import { inReach } from '../stage02/gate/forgottenGate.js';
export const available = (stage, id) => !stage.respawns?.[id]?.active;
export const using = (stage, id, object, inputs) => available(stage,id) &&
  stage.players[id].grounded && inReach(stage.players[id],object,24) && !!inputs[id]?.interactHeld;

export class CounterweightPuzzle {
  liftY=565;
  charge=0;
  done=false;
  held=false;
  update(dt,stage,inputs) {
    this.held=using(stage,1,C.winch,inputs);
    const before=this.liftY;
    this.liftY=Math.max(350,Math.min(565,this.liftY+(this.done || this.held?-80:65)*dt));
    // Transport riders with the physical platform before the normal collision step.
    for(const p of stage.players) if(p.grounded && Math.abs(p.y+p.h-before)<2 && p.x+p.w>C.lift.x && p.x<C.lift.x+C.lift.w) p.y+=this.liftY-before;
    if(this.done) return;
    const p=stage.players[0];
    const latch=using(stage,0,C.latch,inputs) && p.sizeScale===.4 && this.held && this.liftY<=351;
    this.charge=latch?Math.min(1,this.charge+dt):0;
    if(this.charge>=1) {this.done=true;stage.taskCompleted(1);}
  }
}

export class SolarPuzzle {
  shutterOpen=false;
  focused=false;
  matched=0;
  done=false;
  flareUntil=0;
  update(_dt,stage,inputs) {
    if(this.done) {this.focused=false;return;}
    if(available(stage,1) && inputs[1].interact && inReach(stage.players[1],S.shutter)) this.shutterOpen=!this.shutterOpen;
    this.focused=this.shutterOpen && using(stage,0,S.reader,inputs);
    if(!available(stage,1) || !inputs[1].interact) return;
    const dial=S.dials.find(d=>inReach(stage.players[1],d,18));
    if(!dial) return;
    if(!this.focused) {stage.say(1,'Zonder licht kan ik de volgorde niet zien.');return;}
    if(dial.symbol!==S.code[this.matched]) {
      this.matched=0;this.flareUntil=stage.time+1.5;
      stage.say(0,'De tekens beginnen weer bij het eerste oog!');return;
    }
    this.matched++;
    if(this.matched===S.code.length) {this.done=true;stage.taskCompleted(2);}
  }
}
