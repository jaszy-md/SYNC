import { WORLD, TITLES, door } from './stage03Layout.js';
import { egyptAssets, polygon } from './egyptAssets.js';

export function drawExterior(ctx, time = 0, assets = egyptAssets) {
  const sky=ctx.createLinearGradient(0,0,0,580);sky.addColorStop(0,'#254256');sky.addColorStop(.65,'#d99b66');sky.addColorStop(1,'#edc389');ctx.fillStyle=sky;ctx.fillRect(0,0,1200,660);
  ctx.fillStyle='#ffe2a6';ctx.beginPath();ctx.arc(280,190,53,0,Math.PI*2);ctx.fill();
  for(let i=0;i<3;i++) polygon(ctx,[[i*430-160,530],[i*430+170,300+i*30],[i*430+430,530]],i%2?'#b58e65':'#c69c72');
  assets.pyramid(ctx);
  polygon(ctx,[[0,548],[180,510],[410,551],[620,535],[800,580],[0,580]],'#d6b17a');
  assets.sandstone(ctx,0,580,1200,80,true);
  for(const x of [740,1000]) {assets.sandstone(ctx,x,435,26,145);polygon(ctx,[[x,435],[x+13,403],[x+26,435]],'#d7ba80');assets.glyph(ctx,x+13,470,'eye');}
  for(let i=0;i<28;i++){ctx.fillStyle='#f9d99b66';ctx.fillRect((i*73+time*15)%1200,590+(i*19)%60,12,1);}
}

export function drawEgypt(ctx, stage) {
  const assets = stage.assets ?? egyptAssets;
  if(stage.room==='exterior') drawExterior(ctx,stage.time,assets);
  else {ctx.fillStyle='#17242b';ctx.fillRect(0,0,WORLD.width,WORLD.height);stage.solids.forEach(s=>assets.sandstone(ctx,s.x,s.y,s.w,s.h));}
  assets.sandstone(ctx,door.x-16,door.y-18,door.w+32,door.h+18,true);
  ctx.fillStyle=stage.entranceOpen?'#191d23':'#534634';ctx.fillRect(door.x,door.y,door.w,door.h);
  if(stage.room==='exterior') for(const [id,x] of [900,1015].entries()) {
    ctx.fillStyle=stage.entryHold>0?'#99e4da':'#654f37';ctx.fillRect(x,570,48,10);
    assets.glyph(ctx,x+24,553,id?'ankh':'eye',id?'#ffbf74':'#82e5ee');
  }
  ctx.fillStyle = '#efdbac';
  ctx.textAlign = 'center';
  ctx.font = '700 22px monospace';
  ctx.fillText(TITLES[stage.room], 600, 86);
}
