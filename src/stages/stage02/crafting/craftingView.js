import {
  BENCH,
  CRAFT_STEPS,
  CLOSE,
  HAMMER_STORAGE,
  RACK,
  benchFrame,
  MATERIAL_POSES,
} from './craftingConfig.js';
import { drawCraftAsset, drawHammer, drawAssetHighlight } from './craftingAssets.js';
import { partPose, withObjectTransform } from './objectTransform.js';
import { hammerPose, hammerImagePose } from './hammerInteraction.js';
import { assetKind, assetLayout, nailVisual, nailHeadPoint } from './assetGeometry.js';
import { TOOL_VISUALS } from './assetConfig.js';

// Three clear invitation pulses, then the quiet continuous required-object glow.
export function stepGlow(age, reducedMotion = false) {
  const glow = TOOL_VISUALS.glow;
  if (reducedMotion) return glow.alpha;
  const quiet = glow.alpha * (0.8 + Math.sin(age * glow.pulseSpeed) * 0.12);
  return age < 2.1 ? quiet + 0.35 * (0.5 + 0.5 * Math.cos((age * Math.PI * 2) / 0.7)) : quiet;
}
export function drawMaterials(ctx) {
  for (const [i, pose] of MATERIAL_POSES.entries())
    drawCraftAsset(ctx, i ? 'plankB' : 'plankA', pose.x, pose.y, pose.w, pose.h, pose.angle);
}
function label(ctx, text, x, y, color = '#ead9b5', size = 14, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = 'bold ' + size + 'px monospace';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}
function tick(ctx, x, y) {
  ctx.strokeStyle = '#9ed68d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 5, y);
  ctx.lineTo(x - 1, y + 4);
  ctx.lineTo(x + 7, y - 5);
  ctx.stroke();
}
function outline(ctx, pose, color, pad = 2) {
  withObjectTransform(ctx, pose, () => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(-pose.w / 2 - pad, -pose.h / 2 - pad, pose.w + 2 * pad, pose.h + 2 * pad);
  });
}
export function requiredObjects(craft) {
  return craft.parts.filter((part) => part.phase === craft.state && !part.placed);
}
function contour(ctx, part, target, valid = false) {
  ctx.save();
  ctx.globalAlpha *= valid ? 0.85 : 0.5;
  ctx.strokeStyle = valid ? '#a9db94' : '#cbb57b';
  ctx.lineWidth = 1.5;
  ctx.setLineDash(valid ? [] : [4, 4]);
  if (part.kind === 'nail') {
    ctx.beginPath();
    ctx.arc(target.x, target.y, 5, 0, Math.PI * 2);
    ctx.stroke();
  } else
    withObjectTransform(ctx, { ...part, ...target, angle: target.angle ?? 0 }, () => {
      const r = assetLayout(assetKind(part), part.w, part.h);
      if (part.kind === 'connector') {
        const x = r.x,
          y = r.y,
          w = r.w,
          h = r.h,
          c = Math.min(5, h * 0.2);
        ctx.beginPath();
        ctx.moveTo(x + c, y);
        ctx.lineTo(x + w - c, y);
        ctx.lineTo(x + w, y + c);
        ctx.lineTo(x + w, y + h - c);
        ctx.lineTo(x + w - c, y + h);
        ctx.lineTo(x + c, y + h);
        ctx.lineTo(x, y + h - c);
        ctx.lineTo(x, y + c);
        ctx.lineTo(x + c, y);
        ctx.stroke();
      } else ctx.strokeRect(r.x, r.y, r.w, r.h);
    });
  ctx.restore();
}
export function drawCrafting(ctx, craft, world, reducedMotion = false) {
  if (craft.opacity <= 0) return;
  const frame = benchFrame(world);
  const complete = craft.state === 'complete' || craft.state === 'delivered';
  ctx.save();
  ctx.globalAlpha *= craft.opacity;
  ctx.fillStyle = '#071b1c80';
  ctx.fillRect(0, 0, world.width, world.height);
  ctx.translate(frame.x, frame.y);
  ctx.scale(frame.scale, frame.scale);
  ctx.fillStyle = '#09100f80';
  ctx.fillRect(6, 9, BENCH.width, BENCH.height);
  drawCraftAsset(ctx, 'bench', 480, 250, 960, 500);
  ctx.fillStyle = '#171d18ed';
  ctx.fillRect(20, 17, 920, 109);
  label(ctx, complete ? 'Oversteekplanken klaar' : 'Oversteekplanken', 38, 48, '#f2d89b', 25);
  CRAFT_STEPS.forEach((item, index) => {
    const done = complete || craft.stepIndex > index,
      active = craft.state === item.state,
      x = 40 + index * 205;
    ctx.fillStyle = active ? '#b79855' : '#363d2c';
    ctx.fillRect(x, 98, 182, 3);
    if (done) tick(ctx, x + 7, 111);
    drawCraftAsset(ctx, ['plankA', 'connector', 'nail', 'hammer'][index], x + 100, 112, 42, 24);
  });
  ctx.fillStyle = '#4f4430';
  ctx.fillRect(CLOSE.x, CLOSE.y, CLOSE.w, CLOSE.h);
  outline(
    ctx,
    { x: CLOSE.x + CLOSE.w / 2, y: CLOSE.y + CLOSE.h / 2, w: CLOSE.w, h: CLOSE.h },
    '#b49868',
    0,
  );
  label(ctx, '×', CLOSE.x + CLOSE.w / 2, 38, '#ebdcb9', 26, 'center');
  ctx.fillStyle = '#151d1bb3';
  ctx.fillRect(28, 140, 662, 308);
  drawCraftAsset(ctx, 'rack', RACK.x + RACK.w / 2, RACK.y + RACK.h / 2, RACK.w, RACK.h);
  drawCraftAsset(ctx, 'plankA', 821, 155, 206, 22);
  ctx.save();
  ctx.globalAlpha *=
    craft.hammer.state !== 'available' ? 0.12 : craft.state === 'hammer' ? 1 : 0.55;
  withObjectTransform(ctx, HAMMER_STORAGE, () =>
    drawCraftAsset(ctx, 'hammer', 0, 0, HAMMER_STORAGE.w, HAMMER_STORAGE.h),
  );
  ctx.restore();
  const glow = TOOL_VISUALS.glow;
  const pulse = stepGlow(craft.age, reducedMotion);
  if (craft.state === 'hammer' && craft.hammer.state === 'available')
    drawAssetHighlight(
      ctx,
      'hammer',
      HAMMER_STORAGE,
      craft.hover === 'hammer' ? '#fff1be' : glow.color,
      pulse,
    );
  for (const part of craft.parts)
    if (part.phase === craft.state && !part.placed) contour(ctx, part, part.target);
  const shake = reducedMotion
    ? 0
    : Math.max(...craft.nails.map((n) => n.impact ?? 0)) * Math.sin(craft.age * 180) * 2;
  const ordered = [...craft.parts].sort(
    (a, b) => Number(a === craft.drag?.part) - Number(b === craft.drag?.part),
  );
  for (const part of ordered) {
    // Inactive materials remain visible in their rack slots from the start.
    const active = part.phase === craft.state && !part.placed;
    if (part.kind !== 'plank') {
      ctx.save();
      ctx.globalAlpha *= 0.16;
      outline(ctx, { ...part, ...part.home }, '#d5c293', 1);
      ctx.restore();
    }
    const pose = partPose(part, reducedMotion);
    if (part.placed) pose.y += shake;
    ctx.save();
    if (!part.placed && !active) ctx.globalAlpha *= 0.55;
    const kind = assetKind(part);
    if (part.kind === 'nail' && part.placed) {
      const p = nailVisual(part);
      ctx.save();
      ctx.beginPath();
      ctx.rect(p.x - 12, p.y - p.h, 24, p.clipY - p.y + p.h);
      ctx.clip();
      drawCraftAsset(ctx, 'nail', p.x, p.y, p.w, p.h);
      ctx.restore();
      if (part.feedback > 0) {
        const head = nailHeadPoint(part);
        outline(ctx, { ...head, w: 12, h: 4 }, '#9ed68d', 1);
      }
    } else {
      withObjectTransform(ctx, pose, () => drawCraftAsset(ctx, kind, 0, 0, part.w, part.h));
      if (active && craft.drag?.part !== part)
        drawAssetHighlight(ctx, kind, pose, glow.color, pulse);
      if ((craft.hover === part.id && active) || craft.drag?.part === part)
        drawAssetHighlight(
          ctx,
          kind,
          pose,
          craft.placement && craft.drag?.part === part
            ? '#b4e29a'
            : craft.drag?.part === part
              ? '#9fe0d5'
              : '#fff1be',
          0.8,
        );
      if (part.feedback > 0)
        drawAssetHighlight(ctx, kind, pose, '#9ed68d', Math.min(1, part.feedback / 0.15));
    }
    ctx.restore();
  }
  // Nail contours must be above both boards and connectors.
  if (craft.state === 'nails')
    for (const nail of craft.nails)
      if (!nail.placed) contour(ctx, { ...nail, w: 12, h: 12 }, nail.target);
  if (craft.drag && craft.placement) contour(ctx, craft.drag.part, craft.placement, true);
  if (craft.targetNail) {
    const nail = craft.targetNail;
    const head = nailHeadPoint(nail);
    ctx.strokeStyle = '#e5d58b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(head.x, head.y, 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (craft.hammer.state !== 'available') {
    drawHammer(ctx, hammerPose(craft.hammer));
    if (craft.hammer.state === 'ready')
      drawAssetHighlight(
        ctx,
        'hammer',
        hammerImagePose(craft.hammer),
        craft.hover === 'active-hammer' ? '#fff7df' : '#9fe0d5',
        craft.hover === 'active-hammer' ? 0.95 : pulse * 0.6,
      );
  }
  if (!reducedMotion)
    for (const p of craft.particles) {
      ctx.save();
      ctx.globalAlpha *= Math.min(1, p.life * 5);
      ctx.fillStyle = '#dfba75';
      ctx.fillRect(p.x, p.y, 3, 2);
      ctx.restore();
    }
  if (complete) outline(ctx, { x: 372.5, y: 280, w: 500, h: 52 }, '#bce19d', 3);
  if (craft.method.type !== 'mouse') {
    const { x, y } = craft.cursor;
    ctx.strokeStyle = '#fff2c2';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 5, y - 5, 10, 10);
    ctx.beginPath();
    ctx.moveTo(x - 10, y);
    ctx.lineTo(x - 6, y);
    ctx.moveTo(x + 6, y);
    ctx.lineTo(x + 10, y);
    ctx.moveTo(x, y - 10);
    ctx.lineTo(x, y - 6);
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x, y + 10);
    ctx.stroke();
  }
  if (craft.state === 'hammer') {
    const hits = craft.nails.reduce((sum, nail) => sum + nail.hits, 0);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i < hits ? '#bce19d' : '#514d39';
      ctx.beginPath();
      ctx.arc(392 + i * 16, 466, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
