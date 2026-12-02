import {
  BENCH,
  CRAFT_STEPS,
  HITS_REQUIRED,
  CLOSE,
  HAMMER_HOME,
  benchFrame,
  nailHead,
  MATERIAL_POSES,
} from './craftingConfig.js';
import { drawCraftAsset, drawHammer } from './craftingAssets.js';

export function drawMaterials(ctx) {
  for (const [i, pose] of MATERIAL_POSES.entries())
    drawCraftAsset(ctx, i ? 'plankB' : 'plankA', pose.x, pose.y, pose.w, pose.h, pose.angle);
}

function label(ctx, text, x, y, color = '#ead9b5', size = 14, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}
function tick(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#9ed68d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-5, 0);
  ctx.lineTo(-1, 4);
  ctx.lineTo(7, -5);
  ctx.stroke();
  ctx.restore();
}
function contour(ctx, part, ready) {
  const { x, y } = part.target;
  ctx.save();
  ctx.globalAlpha *= ready ? 0.85 : 0.25;
  ctx.strokeStyle = '#e6c789';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  if (part.kind === 'nail') {
    ctx.strokeRect(x - 9, y - 10, 18, 18);
    ctx.fillStyle = '#261b18';
    ctx.fillRect(x - 2, y - 2, 4, 4);
  } else ctx.strokeRect(x - part.w / 2, y - part.h / 2, part.w, part.h);
  ctx.restore();
}

export function drawCrafting(ctx, craft, world, reducedMotion = false) {
  if (craft.opacity <= 0) return;
  const frame = benchFrame(world);
  ctx.save();
  ctx.globalAlpha *= craft.opacity;
  ctx.fillStyle = '#071b1c80';
  ctx.fillRect(0, 0, world.width, world.height);
  ctx.translate(frame.x, frame.y + (reducedMotion ? 0 : (1 - craft.opacity) * 12));
  ctx.scale(frame.scale, frame.scale);
  ctx.fillStyle = '#09100f80';
  ctx.fillRect(6, 9, BENCH.width, BENCH.height);
  drawCraftAsset(ctx, 'bench', BENCH.width / 2, BENCH.height / 2, BENCH.width, BENCH.height);
  ctx.fillStyle = '#171d18ed';
  ctx.fillRect(20, 17, 920, 109);
  label(ctx, 'Bouw een brug', 38, 40, '#f2d89b', 25);
  const complete = craft.state === 'complete' || craft.state === 'delivered';
  const step = CRAFT_STEPS[craft.stepIndex];
  label(ctx, complete ? 'Brug voltooid!' : (step?.instruction ?? ''), 38, 72, '#d6d3b5', 14);
  CRAFT_STEPS.forEach((item, index) => {
    const done = complete || craft.stepIndex > index;
    const active = craft.state === item.state;
    const x = 40 + index * 205;
    ctx.fillStyle = active ? '#7a673b' : '#363d2c';
    ctx.fillRect(x, 98, 182, 3);
    if (done) tick(ctx, x + 7, 111, 0.7);
    label(
      ctx,
      `${done ? '  ' : `${index + 1}. `}${item.label}`,
      x,
      111,
      done ? '#a7d791' : active ? '#ffe4a3' : '#a9ac95',
      12,
    );
  });
  ctx.fillStyle = '#4f4430';
  ctx.fillRect(CLOSE.x, CLOSE.y, CLOSE.w, CLOSE.h);
  ctx.strokeStyle = '#b49868';
  ctx.lineWidth = 1;
  ctx.strokeRect(CLOSE.x, CLOSE.y, CLOSE.w, CLOSE.h);
  label(
    ctx,
    complete ? 'Klaar!' : 'Sluiten · Esc',
    CLOSE.x + CLOSE.w / 2,
    38,
    '#ebdcb9',
    12,
    'center',
  );
  ctx.fillStyle = '#151d1bb3';
  ctx.fillRect(28, 140, 662, 308);
  ctx.fillStyle = '#211c16c9';
  ctx.fillRect(710, 140, 222, 308);
  label(ctx, 'WERKBANK', 46, 155, '#929f88', 11);
  label(ctx, 'GEREEDSCHAP', 728, 155, '#c6b68e', 12);
  for (const part of craft.parts) {
    if (!part.placed && part.kind === 'plank') contour(ctx, part, part.phase === craft.state);
  }
  const shake = reducedMotion
    ? 0
    : Math.max(...craft.nails.map((nail) => nail.feedback)) * Math.sin(craft.age * 180) * 4;
  const ordered = [...craft.parts].sort(
    (a, b) => Number(a === craft.drag?.part) - Number(b === craft.drag?.part),
  );
  for (const part of ordered) {
    if (
      part.phase !== 'planks' &&
      !part.placed &&
      craft.stepIndex < CRAFT_STEPS.findIndex((s) => s.state === part.phase) &&
      !complete
    )
      continue;
    // Draw holes above the assembled wood, so the boards never hide nail targets.
    if (!part.placed && part.kind !== 'plank' && part.phase === craft.state)
      contour(ctx, part, true);
    ctx.save();
    if (!part.placed && part.phase !== craft.state) ctx.globalAlpha *= 0.45;
    const remaining = reducedMotion ? 0 : (part.snapRemaining ?? 0) / 0.22;
    const blend = remaining * remaining * (3 - 2 * remaining);
    const x = part.x + ((part.snapFrom?.x ?? part.x) - part.x) * blend,
      y = part.y + ((part.snapFrom?.y ?? part.y) - part.y) * blend + (part.placed ? shake : 0);
    if (craft.hover === part.id || craft.drag?.part === part) {
      ctx.fillStyle = '#e8cd7426';
      ctx.fillRect(x - part.w / 2 - 5, y - part.h / 2 - 5, part.w + 10, part.h + 10);
    }
    if (part.kind === 'nail' && part.placed) {
      const protrusion = 24 * (1 - part.hits / HITS_REQUIRED);
      drawCraftAsset(ctx, 'nail', x, y - protrusion / 2, 13, Math.max(6, protrusion));
      if (craft.state === 'hammer' || complete)
        label(ctx, `${part.hits}/3`, x, part.target.y + 22, '#f1deb2', 10, 'center');
    } else
      drawCraftAsset(
        ctx,
        part.kind === 'plank' ? (part.id === 'plank-a' ? 'plankA' : 'plankB') : part.kind,
        x,
        y,
        part.w,
        part.h,
        part.angle,
      );
    if (
      part.placed &&
      (part.kind !== 'nail' || part.hits === HITS_REQUIRED || craft.state === 'nails')
    )
      tick(
        ctx,
        x + part.w / 2 + 10,
        y - part.h / 2 - 8,
        part.feedback > 0 && !reducedMotion ? 1 + part.feedback * 0.6 : 1,
      );
    ctx.restore();
  }
  if (craft.state === 'hammer' || complete) {
    if (!craft.hammer.selected) {
      drawHammer(ctx, { ...HAMMER_HOME, angle: -0.22 });
      if (!complete) label(ctx, 'Pak de hamer', 821, 432, '#d4c098', 12, 'center');
    }
    if (craft.hammer.selected) drawHammer(ctx, craft.hammer);
  } else {
    ctx.save();
    ctx.globalAlpha *= 0.32;
    drawHammer(ctx, { ...HAMMER_HOME, angle: -0.22 });
    ctx.restore();
  }
  if (!reducedMotion)
    for (const particle of craft.particles) {
      ctx.globalAlpha = craft.opacity * Math.min(1, particle.life * 5);
      ctx.fillStyle = '#dfba75';
      ctx.fillRect(particle.x, particle.y, 3, 2);
    }
  ctx.globalAlpha = craft.opacity;
  if (complete) {
    ctx.save();
    ctx.globalAlpha *= reducedMotion ? 0.6 : 0.35 + Math.sin(craft.age * 5) ** 2 * 0.35;
    ctx.strokeStyle = '#bce19d';
    ctx.lineWidth = 2;
    ctx.strokeRect(117, 200, 512, 132);
    ctx.restore();
  }
  label(
    ctx,
    complete
      ? 'Stevig gebouwd. Tijd om je partner te helpen!'
      : craft.state === 'hammer'
        ? 'Omhoog tillen → omlaag slaan. Drie slagen per spijker.'
        : 'Sleep met de muis · Je voortgang blijft bewaard bij sluiten',
    480,
    473,
    complete ? '#bce19d' : '#ccbfa0',
    13,
    'center',
  );
  ctx.restore();
}
