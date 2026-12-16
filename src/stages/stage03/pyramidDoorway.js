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
