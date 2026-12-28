// A dark passage with slow drifting sand and shadow, without portal light or glow.
export function drawDoorway(ctx, stage, door) {
  const t = stage.motion?.matches ? 0 : stage.time;
  ctx.save();
  ctx.beginPath();
  ctx.rect(door.x, door.y, door.w, door.h);
  ctx.clip();
  const depth = ctx.createLinearGradient(door.x, 0, door.x + door.w, 0);
  depth.addColorStop(0, '#302b24');
  depth.addColorStop(0.5, '#121615');
  depth.addColorStop(1, '#393127');
  ctx.fillStyle = depth;
  ctx.fillRect(door.x, door.y, door.w, door.h);
  for (let i = 0; i < 7; i++) {
    const y = door.y + ((i * 23 + t * 7) % (door.h + 35)) - 20;
    ctx.fillStyle = i % 2 ? '#8c795312' : '#050b0a30';
    ctx.beginPath();
    ctx.moveTo(door.x, y);
    for (let x = 0; x <= door.w; x += 6)
      ctx.lineTo(door.x + x, y + Math.sin(x * 0.065 + t * 0.6 + i) * 7);
    ctx.lineTo(door.x + door.w, y + 21);
    ctx.lineTo(door.x, y + 21);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#b49b6a30';
  for (let i = 0; i < 9; i++)
    ctx.fillRect(
      door.x + 8 + ((i * 19 + Math.sin(t * 0.3 + i) * 4) % (door.w - 16)),
      door.y + ((i * 31 + t * 5) % door.h),
      1,
      1,
    );
  ctx.restore();
}
// Carved Egyptian frame around an opening: painted jambs, a worn threshold and a flared
// cornice with a winged sun. Purely visual; every door keeps its own size and collisions.
export function drawDoorFrame(ctx, door, { jamb = 14, lintel = 18, overhang = 18 } = {}) {
  const { x, y, w, h } = door,
    right = x + w,
    bottom = y + h,
    middle = x + w / 2;
  ctx.save();
  // Light catches the inner edges, so the passage reads as a deep opening.
  for (const [edge, inward] of [
    [x, 1],
    [right, -1],
  ]) {
    ctx.fillStyle = '#6d5836';
    ctx.beginPath();
    ctx.moveTo(edge, y);
    ctx.lineTo(edge + inward * 8, y + 10);
    ctx.lineTo(edge + inward * 8, bottom - 5);
    ctx.lineTo(edge, bottom);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#4c3d26';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(right, y);
  ctx.lineTo(right - 8, y + 10);
  ctx.lineTo(x + 8, y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a88b55';
  ctx.fillRect(x, bottom - 5, w, 5);
  for (const left of [x - jamb, right]) {
    ctx.fillStyle = '#c7a868';
    ctx.fillRect(left, y, jamb, h);
    ctx.fillStyle = '#e8cf93';
    ctx.fillRect(left, y, 2, h);
    ctx.fillStyle = '#7c6439';
    ctx.fillRect(left + jamb - 2, y, 2, h);
    for (let i = 0, top = y + 8; top + 13 < bottom - 16; i++, top += 17) {
      ctx.fillStyle = ['#3c6f86', '#a4492f', '#8a713f'][i % 3];
      ctx.fillRect(left + 4, top, jamb - 8, 11);
      ctx.fillStyle = '#e8cf9355';
      ctx.fillRect(left + 4, top, jamb - 8, 2);
    }
    ctx.fillStyle = '#d8bc7e';
    ctx.fillRect(left - 2, bottom - 12, jamb + 4, 12);
    ctx.fillStyle = '#7c6439';
    ctx.fillRect(left - 2, bottom - 12, jamb + 4, 1);
  }
  const top = y - lintel;
  ctx.beginPath();
  ctx.moveTo(x - overhang, top);
  ctx.lineTo(right + overhang, top);
  ctx.quadraticCurveTo(right + jamb, top + lintel * 0.45, right + jamb, y);
  ctx.lineTo(x - jamb, y);
  ctx.quadraticCurveTo(x - jamb, top + lintel * 0.45, x - overhang, top);
  ctx.closePath();
  ctx.fillStyle = '#d2b36f';
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let i = 0, sx = x - overhang + 3; sx < right + overhang; i++, sx += 9) {
    ctx.fillStyle = ['#3c6f86', '#d2b36f', '#a4492f', '#d2b36f'][i % 4];
    ctx.fillRect(sx, top + 4, 5, lintel - 8);
  }
  ctx.restore();
  ctx.fillStyle = '#efd99f';
  ctx.fillRect(x - overhang, top, w + overhang * 2, 3);
  ctx.fillStyle = '#7c6439';
  ctx.fillRect(x - jamb, y - 3, w + jamb * 2, 3);
  // Winged sun in the middle of the cornice.
  const cy = top + lintel / 2 + 1,
    span = Math.min(34, w * 0.36);
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ['#e8c565', '#3c6f86', '#e8c565'][i];
      ctx.beginPath();
      ctx.moveTo(middle + side * 5, cy - 4 + i * 3);
      ctx.lineTo(middle + side * (span - i * 7), cy - 5 + i * 3);
      ctx.lineTo(middle + side * (span - 4 - i * 7), cy - 2 + i * 3);
      ctx.lineTo(middle + side * 5, cy - 1 + i * 3);
      ctx.closePath();
      ctx.fill();
    }
  ctx.fillStyle = '#f3cf6a';
  ctx.strokeStyle = '#7c4a22';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(middle, cy, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
