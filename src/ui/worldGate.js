import { Player } from '../entities/player/createPlayer.js';
import { FINALE } from '../stages/stage03/tomb/summit.js';
import { drawFarPyramid, FAR_TIP } from '../stages/stage03/tomb/summitView.js';
import { drawSpeechBubble } from './components/speechBubble.js';
import { loadLevel5 } from './level5Access.js';
import { createPixelChange, drawScatter, pixelBlocks, PIXEL_CHANGE_TIME } from './pixelChange.js';
import { mountTransitionVideo } from './transitionVideo.js';
import { isWide } from './wideScreen.js';

const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => t * t * (3 - 2 * t);
const LINES = [
  { id: 1, from: FINALE.burst + 0.5, to: FINALE.burst + 2.1, text: 'Aaaahhh!' },
  {
    id: 0,
    from: FINALE.change + 0.55,
    to: FINALE.scatter + 0.1,
    text: 'Wow, de wereld verandert!',
  },
];
const SCATTER_TIME = 1.5;
const CREW_BLOCKS = 40;

// Fixed pieces around the point of the pyramid: rings of irregular four-sided shards.
export function createShards(count = 18, rings = [0, 0.1, 0.24, 0.42, 0.66, 1.15]) {
  const noise = (n) => {
    const v = Math.sin(n * 127.1) * 43758.5453;
    return v - Math.floor(v);
  };
  const corner = (ring, i) => {
    const k = ((i % count) + count) % count,
      n = ring * 31 + k,
      r = ring === 0 ? 0 : rings[ring] * (ring === rings.length - 1 ? 1 : 0.8 + noise(n) * 0.4),
      a = ((k + (ring % 2) / 2 + (noise(n + 500) - 0.5) * 0.5) / count) * Math.PI * 2;
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  const shards = [];
  for (let ring = 0; ring < rings.length - 1; ring++)
    for (let i = 0; i < count; i++) {
      const points = [corner(ring, i), corner(ring + 1, i), corner(ring + 1, i + 1)];
      if (ring) points.push(corner(ring, i + 1));
      const x = points.reduce((sum, p) => sum + p[0], 0) / points.length,
        y = points.reduce((sum, p) => sum + p[1], 0) / points.length,
        n = ring * 57 + i;
      shards.push({
        points,
        x,
        y,
        ring,
        spin: noise(n) * 3 - 1.5,
        speed: 0.7 + noise(n + 9) * 0.8,
      });
    }
  return shards;
}
// How a 1200 x 660 picture covers a page. On a very wide page it keeps its full height and
// whoever draws it continues the picture on both sides.
export function coverPage(width, height) {
  const scale = isWide(width, height) ? height / 660 : Math.max(width / 1200, height / 660);
  return { scale, x: (width - 1200 * scale) / 2, y: (height - 660 * scale) / 2 };
}

// The ending with three diamonds takes over the whole page: the game window grows into it,
// everything shakes and breaks open, and Level 5 lies behind it.
export function createWorldGate(app) {
  const doc = globalThis.document;
  if (!doc?.createElement || !app?.append)
    return { follow() {}, open: () => ({ stop() {} }), close() {} };
  const still = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const shards = createShards();
  let root = null,
    canvas,
    ctx,
    world,
    pixels = null,
    pictures = [],
    film = null,
    crew = [],
    game = null,
    stage = null,
    snapshot = null,
    t = 0,
    ended = false,
    last = 0,
    frame = 0;

  function mount(characters, videoSrc) {
    root = doc.createElement('div');
    root.className = 'world-gate';
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML =
      '<div class="gate-world"><img class="gate-side" style="--side: 0; --flip: 1" alt="">' +
      '<img class="gate-side" style="--side: -1" alt="">' +
      '<img class="gate-side" style="--side: 1" alt=""><img data-video-fallback alt="" hidden><video muted loop playsinline preload="auto"></video></div>' +
      '<canvas></canvas>';
    app.append(root);
    canvas = root.querySelector('canvas');
    ctx = canvas.getContext('2d');
    world = root.querySelector('.gate-world');
    pixels = createPixelChange(doc);
    pictures = [];
    crew = characters.map((c, id) => new Player(id, c, { x: 0, y: 0 }, {}));
    const mine = root;
    loadLevel5().then((config) => {
      if (root !== mine) return;
      world.querySelectorAll('img').forEach((image) => (image.src = config.beeldWereld));
      // React to a missing film with the still picture, never with an empty page.
      film = mountTransitionVideo(world, { src: videoSrc ?? config.filmWereld });
    });
  }
  function close() {
    cancelAnimationFrame(frame);
    film?.stop();
    root?.remove();
    app.classList.remove('gate-open', 'gate-ended');
    if (stage) stage.pageFinale = false;
    root = film = snapshot = game = stage = pixels = null;
    pictures = [];
    ended = false;
    t = 0;
  }
  function size() {
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1),
      w = innerWidth,
      h = innerHeight;
    if (canvas.width !== Math.ceil(w * dpr) || canvas.height !== Math.ceil(h * dpr)) {
      canvas.width = Math.ceil(w * dpr);
      canvas.height = Math.ceil(h * dpr);
      snapshot = null;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { w, h, dpr };
  }
  // The window and the pyramid around it are one picture; moving closer makes them the page.
  function drawMerge(w, h) {
    const rect = game.getBoundingClientRect();
    if (!rect.width) return;
    // On a very wide page the pyramid around the game already fills both sides.
    const cover = isWide(w, h) ? h / rect.height : Math.max(w / rect.width, h / rect.height) * 1.03,
      k = still() ? 1 : ease(clamp((t - FINALE.grow - 0.3) / (FINALE.full - FINALE.grow - 0.3))),
      zoom = cover ** k,
      cx = rect.left + rect.width / 2,
      cy = rect.top + rect.height / 2;
    ctx.save();
    ctx.globalAlpha = clamp((t - FINALE.grow) / 0.5);
    ctx.translate(cx + (w / 2 - cx) * k, cy + (h / 2 - cy) * k);
    ctx.scale(zoom, zoom);
    ctx.translate(-cx, -cy);
    const around = app.querySelector('#egypt-pyramid-surround');
    if (around?.width) ctx.drawImage(around, 0, 0, w, h);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(game, rect.left, rect.top, rect.width, rect.height);
    ctx.restore();
  }
  function drawFar(g, w, h) {
    const c = coverPage(w, h);
    g.save();
    g.translate(c.x, c.y);
    g.scale(c.scale, c.scale);
    drawFarPyramid(g, t - FINALE.wide, t, Math.max(0, c.x / c.scale));
    g.restore();
    return { x: c.x + FAR_TIP.x * c.scale, y: c.y + FAR_TIP.y * c.scale };
  }
  function outline(points, reach) {
    ctx.beginPath();
    points.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x * reach, y * reach));
    ctx.closePath();
  }
  function drawCracks(w, h, tip) {
    const k = clamp((t - FINALE.crack) / (FINALE.burst - FINALE.crack)),
      reach = Math.hypot(w, h);
    if (!k) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, reach * k * k * 1.1 + 20, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(tip.x, tip.y);
    ctx.lineJoin = 'round';
    for (const [width, color] of [
      [12 * k + 3, '#7fe9ff55'],
      [5 * k + 2, '#ffd766'],
      [2 * k + 0.6, '#ffffff'],
    ]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      for (const s of shards) {
        outline(s.points, reach);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawBurst(w, h, dpr) {
    if (!snapshot) {
      const layer = doc.createElement('canvas');
      layer.width = canvas.width;
      layer.height = canvas.height;
      const g = layer.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      snapshot = { layer, tip: drawFar(g, w, h) };
    }
    const { layer, tip } = snapshot,
      reach = Math.hypot(w, h),
      age = t - FINALE.burst;
    for (const s of shards) {
      const a = Math.max(0, age - s.ring * 0.06),
        fade = 1 - clamp((a - 0.7) / 0.6);
      if (!fade) continue;
      const push = (a * 0.35 + a * a * 0.9) * s.speed * reach,
        d = Math.hypot(s.x, s.y) || 1,
        grow = 1 + a * a * 1.4;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(
        tip.x + s.x * reach + (s.x / d) * push,
        tip.y + s.y * reach + (s.y / d) * push + a * a * h * 0.25,
      );
      ctx.rotate(s.spin * a);
      ctx.scale(grow, grow * Math.max(0.15, Math.abs(Math.cos(s.spin * a * 1.6))));
      ctx.translate(-s.x * reach, -s.y * reach);
      outline(s.points, reach);
      ctx.save();
      ctx.clip();
      const xs = s.points.map((p) => p[0] * reach + tip.x),
        ys = s.points.map((p) => p[1] * reach + tip.y),
        x = Math.max(0, Math.min(...xs)),
        y = Math.max(0, Math.min(...ys)),
        sw = Math.min(w, Math.max(...xs)) - x,
        sh = Math.min(h, Math.max(...ys)) - y;
      if (sw > 1 && sh > 1)
        ctx.drawImage(layer, x * dpr, y * dpr, sw * dpr, sh * dpr, x - tip.x, y - tip.y, sw, sh);
      ctx.restore();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffe9ad';
      ctx.stroke();
      ctx.restore();
    }
  }
  // Both are thrown out of the pyramid and land in the corners. When the change of graphics
  // reaches them they fall apart into pixels: they do not belong to the next world.
  function drawCrew(w, h) {
    const age = t - FINALE.burst - 0.15,
      calm = still(),
      // Without motion they fade together with the old world.
      gone = calm ? clamp(t - FINALE.burst) : clamp((t - FINALE.scatter) / SCATTER_TIME);
    if (age < 0 || gone === 1) return;
    const scale = Math.max(1.5, Math.min(2.8, (Math.min(h, w * 0.7) / 660) * 1.9));
    // On a very wide page they stay together around the middle.
    const room = isWide(w, h) ? h * 2 : w;
    const spots = crew.map((p, id) => {
      const k = calm ? 1 : clamp(age / 1.5),
        side = id ? 1 : -1,
        end = { x: w / 2 + side * (room / 2 - Math.max(52, room * 0.075)), y: h - 26 },
        from = { x: w / 2 + side * 20, y: h * 0.42 };
      const spot = {
        x: from.x + (end.x - from.x) * k,
        y: from.y + (end.y - from.y) * k * k - Math.sin(k * Math.PI) * h * 0.16,
        turn: k < 1 ? side * k * Math.PI * 4 : 0,
      };
      const size = scale * (0.35 + 0.65 * k);
      Object.assign(p, { x: -14, y: -28, grounded: k === 1, facing: -side });
      if (gone && !calm) {
        const block = Math.max(3, Math.round(scale * 2)),
          box = block * CREW_BLOCKS;
        pictures[id] ??= pixelPicture(p, scale / block);
        drawScatter(ctx, pictures[id], {
          x: spot.x - box / 2,
          y: spot.y - 28 * scale - box / 2,
          count: CREW_BLOCKS,
          block,
          k: gone,
          side,
          reach: Math.min(w, h) * 0.55,
        });
        return { ...spot, size };
      }
      ctx.save();
      ctx.globalAlpha = 1 - gone;
      if (k === 1) {
        ctx.fillStyle = '#05080c66';
        ctx.beginPath();
        ctx.ellipse(spot.x, spot.y, 17 * scale, 4 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.translate(spot.x, spot.y - 28 * size);
      ctx.rotate(spot.turn);
      ctx.scale(size, size);
      p.draw(ctx);
      ctx.restore();
      return { ...spot, size };
    });
    for (const line of LINES) {
      const spot = spots[line.id];
      if (!spot || t < line.from || t > line.to) continue;
      const zoom = Math.max(1.15, scale * 0.62),
        top = spot.y - 64 * spot.size;
      ctx.save();
      ctx.scale(zoom, zoom);
      drawSpeechBubble(
        ctx,
        { x: spot.x / zoom - 14, y: top / zoom, w: 28, h: 56 },
        line.text,
        clamp((t - line.from) * 5) * clamp((line.to - t) * 3),
        { width: w / zoom, height: h / zoom },
        { pointer: true },
      );
      ctx.restore();
    }
  }
  // The character in one colour per block.
  function pixelPicture(player, scale) {
    const large = doc.createElement('canvas'),
      small = doc.createElement('canvas'),
      detail = 8;
    large.width = large.height = CREW_BLOCKS * detail;
    small.width = small.height = CREW_BLOCKS;
    let g = large.getContext('2d');
    g.translate(large.width / 2, large.height / 2);
    g.scale(scale * detail, scale * detail);
    player.draw(g);
    g = small.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(large, 0, 0, CREW_BLOCKS, CREW_BLOCKS);
    return pixelBlocks(g.getImageData(0, 0, CREW_BLOCKS, CREW_BLOCKS));
  }
  function drawPixels(w, h, zoom) {
    if (t >= FINALE.change + PIXEL_CHANGE_TIME) return;
    const video = world.querySelector('video'),
      image = world.querySelector('[data-video-fallback]'),
      source = !video.hidden && video.readyState >= 2 ? video : image.naturalWidth ? image : null,
      c = coverPage(w, h),
      tip = { x: c.x + FAR_TIP.x * c.scale, y: c.y + FAR_TIP.y * c.scale };
    pixels.draw(ctx, source, { w, h, zoom, age: t - FINALE.change, tip });
  }
  // Loose sand and sparks keep the new world alive.
  function drawSparks(w, h) {
    if (still() || t < FINALE.world) return;
    for (let i = 0; i < 46; i++) {
      const x = (i * 197 + Math.sin(t * 0.5 + i) * 40 + t * (6 + (i % 5) * 3)) % (w + 40),
        y = h - ((i * 131 + t * (12 + (i % 7) * 5)) % (h + 40));
      ctx.fillStyle = `rgba(${i % 3 ? '255, 214, 120' : '126, 236, 255'}, ${0.3 + Math.sin(t * 3 + i) * 0.25})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.2 + (i % 3) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function draw() {
    const { w, h, dpr } = size(),
      calm = still(),
      shake = calm ? 0 : pageShake(t),
      zoom = calm
        ? 1
        : 1.22 - 0.17 * ease(clamp((t - FINALE.burst) / (FINALE.end + 1 - FINALE.burst)));
    root.style.visibility = t < FINALE.grow ? 'hidden' : 'visible';
    app.classList.toggle('gate-open', t >= FINALE.full);
    // The whole page moves, films included; the picture is slightly larger than the page.
    root.style.transform = shake
      ? `translate(${Math.sin(t * 71) * shake}px, ${Math.cos(t * 57) * shake}px) rotate(${Math.sin(t * 43) * shake * 0.03}deg) scale(${1 + shake * 0.004})`
      : '';
    if (t >= FINALE.burst && !calm) drawPixels(w, h, zoom);
    if (t < FINALE.wide) drawMerge(w, h);
    else if (t < FINALE.burst) drawCracks(w, h, drawFar(ctx, w, h));
    else if (calm) {
      ctx.globalAlpha = 1 - clamp(t - FINALE.burst);
      drawFar(ctx, w, h);
      ctx.globalAlpha = 1;
    } else if (t < FINALE.burst + 1.8) drawBurst(w, h, dpr);
    // While the page fades in, only the game may be seen behind it.
    world.style.visibility = t < FINALE.burst ? 'hidden' : 'visible';
    world.style.transform = calm ? '' : `scale(${zoom})`;
    drawSparks(w, h);
    drawCrew(w, h);
    if (calm) return;
    // Bright light hides the cuts before the burst; after it the pixels change by themselves.
    const flash = Math.max(
      t >= FINALE.beam ? 0.6 - (t - FINALE.beam) / 0.8 : 0,
      1 - Math.abs(t - FINALE.wide) / 0.35,
      t >= FINALE.burst ? 1 - (t - FINALE.burst) / 0.45 : 0,
    );
    if (flash > 0) {
      ctx.fillStyle = `rgba(255, 240, 200, ${clamp(flash) * 0.95})`;
      ctx.fillRect(0, 0, w, h);
    }
  }
  const loop = (now) => {
    if (!root || !ended) return;
    // A delayed frame can carry a time from before open(); the ending never runs backwards.
    t += Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    draw();
    frame = requestAnimationFrame(loop);
  };
  return {
    // Called after every drawn game frame.
    follow(next, source) {
      const finale = next?.id === 3 ? next.tomb?.finale : null;
      if (!finale?.all) {
        if (root && !ended) close();
        return;
      }
      if (!root)
        mount(
          next.players.map((p) => p.character),
          next.destination?.videoSrc,
        );
      stage = next;
      game = source;
      next.pageFinale = true;
      t = finale.t;
      draw();
    },
    // The end screen keeps the world that is already there, or builds it when it is not.
    open(characters, destination) {
      if (!root) mount(characters, destination?.videoSrc);
      ended = true;
      app.classList.add('gate-ended');
      t = Math.max(t, FINALE.end);
      last = performance.now();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(loop);
      return { stop: close };
    },
    close,
  };
}
export function pageShake(t) {
  if (t < FINALE.grow || t >= FINALE.burst + 0.9) return 0;
  if (t < FINALE.beam) return ((t - FINALE.grow) / (FINALE.beam - FINALE.grow)) * 5;
  if (t < FINALE.crack) return 9;
  if (t < FINALE.burst) return 9 + ((t - FINALE.crack) / (FINALE.burst - FINALE.crack)) * 9;
  return 18 * (1 - (t - FINALE.burst) / 0.9);
}
