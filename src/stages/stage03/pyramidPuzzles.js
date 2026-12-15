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
