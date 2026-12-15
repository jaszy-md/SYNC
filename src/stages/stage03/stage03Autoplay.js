import {ENTRANCE as E} from './stage03Layout.js';
const blank=()=>({move:0,jump:false,interact:false,interactHeld:false,shoot:false});
export class Stage3Autoplay {
 active=true;label='Onderdelen verzamelen';
 sample(s){const a=[blank(),blank()];const walk=(id,x)=>{a[id].move=Math.abs(s.players[id].x-x)>2?Math.sign(x-s.players[id].x):0;return a[id].move===0;};
 if(s.panel?.visible){this.label='Samen het Egyptische mechanisme herstellen';const q=s.panel,p=q.parts.find(p=>!p.placed);if(!p)return a;
 if(q.readerIndex!==p.kind){a[0].move=q.lastReaderMove?0:1;}else a[0].interact=true;
 const c={x:0,y:0,primary:false,cancel:false};const target=q.held===null?p:q.slots.find(t=>t.kind===p.kind);const dx=target.x-q.cursor.x,dy=target.y-q.cursor.y;
 c.x=Math.abs(dx)>2?Math.sign(dx):0;c.y=Math.abs(dy)>2?Math.sign(dy):0;
 if(q.held!==null&&p.angle!==target.angle)c.cancel=true;
 if(Math.hypot(dx,dy)<5&&(q.held===null||p.angle===target.angle)&&q.readerIndex===p.kind)c.primary=true;
 a[1].crafting=c;return a;}
 if(!s.entrance.done){if(!s.entrance.knowledge){if(walk(0,E.clue.x))a[0].interact=true;}
 if(!s.entrance.delivered.every(Boolean)){const i=s.entrance.carrier??s.entrance.delivered.findIndex(x=>!x);const target=s.entrance.carrier!==null?E.bench:E.parts[i];if(walk(1,target.x))a[1].interact=true;}
 else if(!s.entrance.repaired){if(walk(1,E.bench.x))a[1].interact=true;}
 else {this.label='Kettingpoort optillen';if(walk(0,E.bench.x))a[0].interactHeld=true;if(walk(1,E.winch.x))a[1].interactHeld=true;}
 return a;}
 this.label='De doorlopende piramide beklimmen';return a;
 }
}
