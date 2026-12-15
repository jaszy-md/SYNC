import { polygon } from './egyptAssets.js';
export function drawSaw(ctx,saw,time) {
  if(!saw) return;
  const {x,y,r}=saw;
  ctx.save();ctx.strokeStyle='#493b22';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(x,135);ctx.lineTo(x,355);ctx.stroke();
  ctx.strokeStyle='#efcf68';ctx.lineWidth=3;ctx.stroke();
  ctx.translate(x,y);ctx.rotate(time*3);
  const teeth=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2,rad=i%3===0?r:r-7;teeth.push([Math.cos(a)*rad,Math.sin(a)*rad]);}
  polygon(ctx,teeth,'#bec9cb','#f1e8b3');
  ctx.fillStyle='#414e54';ctx.beginPath();ctx.arc(0,0,r*.57,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#e7be5b';ctx.lineWidth=3;ctx.stroke();
  ctx.fillStyle='#879291';ctx.fillRect(-10,-5,20,10);ctx.fillStyle='#192e36';ctx.fillRect(-3,-8,6,16);ctx.restore();
}
export function templeBand(ctx,x,y,w) {
  ctx.fillStyle='#168e99';ctx.fillRect(x,y,w,12);ctx.fillStyle='#f9d16b';ctx.fillRect(x,y,w,2);ctx.fillRect(x,y+11,w,2);
  ctx.strokeStyle='#edd071';ctx.lineWidth=1;
  for(let i=x+3;i<x+w-12;i+=18){ctx.beginPath();ctx.moveTo(i,y+10);ctx.lineTo(i,y+3);ctx.lineTo(i+12,y+3);ctx.lineTo(i+12,y+8);ctx.lineTo(i+5,y+8);ctx.lineTo(i+5,y+6);ctx.stroke();}
}
