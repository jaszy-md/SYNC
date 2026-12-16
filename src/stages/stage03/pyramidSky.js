// The same viewport-aligned sky is used inside and outside the game canvas.
export function drawPyramidSky(ctx, area, top = area.y, bottom = area.y + area.h) {
  const sky = ctx.createLinearGradient(0, top, 0, bottom);
  sky.addColorStop(0, '#2c3546');
  sky.addColorStop(1, '#c7a375');
  ctx.fillStyle = sky;
  ctx.fillRect(area.x, area.y, area.w, area.h);
}

export function drawPyramidSand(ctx, area, groundY, scale = 1) {
  if (groundY >= area.y + area.h) return;
  ctx.fillStyle = '#e3c28e';
  ctx.fillRect(
    area.x,
    Math.max(area.y, groundY),
    area.w,
    area.y + area.h - Math.max(area.y, groundY),
  );
  // Subtle deterministic grains; no separate animated surface at the frame edge.
  for (let i = 0; i < 100; i++) {
    const y = groundY + (8 + ((i * 29) % 130)) * scale;
    if (y < area.y || y > area.y + area.h) continue;
    ctx.fillStyle = i % 3 ? '#f0d7a344' : '#97795844';
    ctx.fillRect(area.x + ((i * 173) % 1200) * scale, y, 2 * scale, scale);
  }
}
