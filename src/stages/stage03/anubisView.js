import { scaleHome, scalePan } from './anubisConfig.js';
export function drawAnubisPanel(ctx, p, _stage, frame) {
  ctx.fillStyle = '#38251a';
  ctx.strokeStyle = '#d5a340';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(frame.x, frame.y, frame.w, frame.h, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f0d39a';
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px Georgia';
  ctx.fillText('THE SCALES OF ANUBIS', 480, -23);
  ctx.font = 'bold 18px Georgia';
  for (const id of [0, 1]) {
    const x = id ? 680 : 30;
    ctx.strokeRect(x, 88, 250, 325);
    ctx.fillText('SPELER ' + (id + 1), x + 125, 66);
    for (const item of p.balance.items[id]) {
      const home = scaleHome(id, item.index),
        pos = p.positions[id][item.index];
      ctx.strokeRect(home.x - 35, home.y - 35, 70, 70);
      ctx.fillStyle = item.placed ? '#b08e40' : '#edc981';
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, 20, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#201c14';
      ctx.font = '10px monospace';
      ctx.fillText(item.name, pos.x, pos.y + 40);
    }
    const pan = scalePan(id, p.balance.angle);
    ctx.strokeStyle = id ? '#e4b472' : '#80cbd2';
    ctx.lineWidth = 3;
    ctx.strokeRect(pan.x - 62, pan.y - 40, 124, 80);
    const c = p.cursors[id];
    ctx.beginPath();
    ctx.arc(c.x, c.y, 8, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(480, 195);
  ctx.rotate(p.balance.angle);
  ctx.strokeStyle = '#dfb34c';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(-145, 0);
  ctx.lineTo(145, 0);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#bb8d34';
  ctx.fillRect(470, 190, 20, 222);
  ctx.font = 'bold 19px Georgia';
  ctx.fillStyle = '#f0d39a';
  ctx.fillText('Vind samen de balans', 480, 455);
  if (p.balance.state === 'sync') {
    ctx.font = 'bold 70px Georgia';
    ctx.fillText('SYNC', 480, 250);
  }
}
