import {Player} from '../../entities/player/createPlayer.js';
import {createSessionState} from '../../core/gameState.js';
import {WORLD,ROOMS,zoneFor,worldSolids,ENTRANCE as E,COUNTERWEIGHT as C,SOLAR as S,SECRET as G} from './stage03Layout.js';
import {PyramidCamera} from './pyramidCamera.js';
import {EntrancePuzzle} from './entrancePuzzle.js';
import {CounterweightPuzzle,SolarPuzzle,SecretPuzzle} from './pyramidPuzzles.js';
import {SunStaff} from './sunStaff.js';
import {DiamondChamber} from './diamondChamber.js';
import {STAGE3_ROUTES} from './stage03Transitions.js';
import {drawEgypt} from './stage03View.js';
import {drawHealth} from '../../ui/components/healthPortrait.js';
import {drawSpeechBubble} from '../../ui/components/speechBubble.js';
import {drawTaskBanner,taskLabel} from '../../ui/components/taskBanner.js';
import {PortalOpening} from '../stage01/portalOpening.js';
import {gateSounds} from '../stage02/gate/gateAudio.js';
import {egyptAssets} from './egyptAssets.js';
import {checkTraps,PyramidTraps} from './pyramidTraps.js';
import {Stage3Autoplay} from './stage03Autoplay.js';
export class Stage3 {
 id=3;
 constructor(characters,_random,session=createSessionState(),{routes=STAGE3_ROUTES,assets}={}){
 this.session=session;this.routes=routes;this.assets={...egyptAssets,...assets};this.motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 this.players=characters.map((c,id)=>new Player(id,c,{x:120+id*65,y:2944},{jumpSpeed:500}));
 this.health=characters.map(()=>({value:4,max:4,invulnerable:0}));this.respawns=[null,null];this.time=0;this.room='exterior';this.complete=false;this.transition=null;this.exitAnimation=null;this.destination=null;this.opening=null;this.autoplay=null;this.taskTimes={};this.secretAt=undefined;this.rewardFlight=null;this.talk=null;this.talkUntil=0;
 this.entrance=new EntrancePuzzle();this.counterweight=new CounterweightPuzzle();this.solar=new SolarPuzzle();this.secret=new SecretPuzzle();this.secret.done=!!session.gems.gold;this.staff=new SunStaff();this.chamber=new DiamondChamber();this.floors=new PyramidTraps();this.camera=new PyramidCamera(this.players);this.solids=worldSolids(this);this.checkpoints=[{x:120,y:3000},{x:185,y:3000}];
 }
 get crafting(){return this.panel;}
 get weaponOwner(){return this.staff.owner;}
 get gemFlight(){return this.rewardFlight?{...this.camera.point(this.rewardFlight),color:'gold',t:this.rewardFlight.t}:null;}
 update(dt,inputs){if(this.opening?.active)return;this.time+=dt;
 if(this.exitAnimation){this.updateExit(dt);return;}
 inputs=this.autoplay?.active?this.autoplay.sample(this):inputs;
 if(!inputs?.[0])inputs=[{},{}];
 for(let id=0;id<2;id++){this.health[id].invulnerable=Math.max(0,this.health[id].invulnerable-dt);this.respawns[id]?.update(dt*2);}
 if(this.panel?.visible){this.panel.update(dt,this,inputs);this.camera.update(dt,this.players);return;}
 this.entrance.update(dt,this,inputs);this.counterweight.update(dt,this,inputs);this.solar.update(dt,this,inputs);this.secret.update(dt,this,inputs);this.staff.update(dt,this,inputs);this.chamber.update(dt,this,inputs);
 this.floors.update(dt,this);this.solids=worldSolids(this);
 for(const p of this.players){if(!this.respawns[p.id]?.active)p.update(inputs[p.id],dt,this.solids,WORLD.width);if(p.y>WORLD.height&&this.hurt(p.id))return;}
 if(checkTraps(this))return;
 this.room=zoneFor(this.players[0]);this.camera.update(dt,this.players);
 if(this.rewardFlight){this.rewardFlight.t+=dt/1.5;if(this.rewardFlight.t>=1){this.session.gems.gold=true;this.rewardFlight=null;}}
 }
 updateExit(dt){this.exitAnimation.t+=dt;if(this.exitAnimation.t>=this.exitAnimation.duration)this.complete=true;}
 say(id,text){this.talk={id,text};this.talkUntil=this.time+4;}
 taskCompleted(n){this.taskTimes[n]=this.time;gateSounds.treasure();}
 staffTargets(){const targets=this.floors.targets();if(this.secret.reveal>0&&!this.secret.discovered)targets.push(G.seal);if(this.solar.panel?.solved&&!this.solar.done)targets.push({x:650,y:1580,w:40,h:40,kind:'altar'});if(this.chamber.panel?.solved&&this.chamber.unlockedAt===null)targets.push({x:580,y:660,w:40,h:40,kind:'crown'});return targets;}
 onStaffHit(t){if(t.kind==='saw')this.floors.freeze(t.index,this);else if(t.kind==='secret-door')this.secret.receiveShot(this);else if(t.kind==='altar'&&this.solar.anchor)this.solar.receiveShot(this);else if(t.kind==='crown')this.chamber.receiveShot?.(this);}
 hurt(id){const h=this.health[id];if(h.invulnerable>0||this.respawns[id]?.active)return false;h.value--;gateSounds.stone(.2);if(h.value<=0){this.reset();return true;}const p=this.players[id],cp=this.checkpoints[id];Object.assign(p,{x:cp.x,y:cp.y-p.h,vx:0,vy:0,grounded:true});h.invulnerable=2;this.respawns[id]=new PortalOpening({local:true});return false;}
 reset(){const characters=this.players.map(p=>p.character);Object.assign(this,new Stage3(characters,undefined,this.session,{routes:this.routes,assets:this.assets}));this.opening=new PortalOpening();}
 enterRoom(room){if(!ROOMS.includes(room))throw new Error('Unknown pyramid area');const points={exterior:[120,3000],counterweight:[180,2480],solar:[160,1680],secret:[150,2120],chamber:[440,760]};const [x,y]=points[room];this.players.forEach((p,id)=>Object.assign(p,{x:x+id*65,y:y-p.h,vx:0,vy:0,grounded:true}));this.room=room;this.camera=new PyramidCamera(this.players);this.camera.update(10,this.players);}
 devSkip(room){this.entrance.done=room!=='exterior';this.counterweight.done=['solar','secret','chamber'].includes(room);this.solar.done=room==='chamber';this.enterRoom(room);}
 getHintMessage(){return 'Ancient Knowledge leest de verborgen tekens en gebruikt de staf. Mechanical Strength draagt onderdelen, beweegt sarcofagen en bedient de zware constructies. Onderzoek de beschadigde mechanismen samen.';}
 startAutoplay(){this.reset();this.autoplay=new Stage3Autoplay();}
 stopAutoplay(){this.autoplay=null;}
 draw(ctx,debug=false,bindings=[]){ctx.save();this.camera.apply(ctx);drawEgypt(ctx,this);for(const p of this.players){ctx.save();ctx.globalAlpha=this.respawns[p.id]?.active?this.respawns[p.id].playerOpacity:this.opening?.active?this.opening.playerOpacity:1;p.draw(ctx);ctx.restore();this.respawns[p.id]?.draw(ctx,[p]);}ctx.restore();drawHealth(ctx,this);
 if(this.talk&&this.talkUntil>this.time)drawSpeechBubble(ctx,this.camera.point(this.players[this.talk.id]),this.talk.text,Math.min(1,this.talkUntil-this.time),{width:1200,height:660},{pointer:true});
 for(const [n,t]of Object.entries(this.taskTimes))drawTaskBanner(ctx,{title:taskLabel(n),subtitle:'COMPLETE!'},this.time-t,1200);
 if(this.secretAt!==undefined)drawTaskBanner(ctx,{title:'SECRET TASK',subtitle:'THE HIDDEN TOMB'},this.time-this.secretAt,1200);
 this.opening?.draw(ctx,this.players.map(p=>this.camera.point(p)));if(this.panel?.visible)this.panel.draw(ctx,this,bindings);
 }
}
