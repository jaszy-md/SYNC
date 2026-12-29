import { setTipLayer } from './controlHints.js';
import { pageZoom } from './wideScreen.js';

// The game picture is 1200 x 660 and gets stretched by the page, which blurs small letters.
// Control tips therefore have their own transparent canvas on top, in real screen pixels.
export function createTipLayer(game, view = globalThis) {
  const canvas = game.ownerDocument.createElement('canvas');
  canvas.className = 'tip-layer';
  canvas.setAttribute('aria-hidden', 'true');
  game.after(canvas);
  const ctx = canvas.getContext('2d');
  let ratio = 0,
    fit = { x: 0, y: 0, scale: 1 },
    stale = true,
    painted = false;
  const density = () => (view.devicePixelRatio || 1) * pageZoom();
  const observer = new ResizeObserver(() => (stale = true));
  observer.observe(game);
  observer.observe(game.parentElement);

  function place() {
    const w = game.clientWidth,
      h = game.clientHeight;
    // Hidden behind a menu: measure again as soon as the game is back.
    if (!w || !h) return;
    stale = false;
    ratio = density();
    Object.assign(canvas.style, {
      left: `${game.offsetLeft + game.clientLeft}px`,
      top: `${game.offsetTop + game.clientTop}px`,
      width: `${w}px`,
      height: `${h}px`,
    });
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    const scale = Math.min(canvas.width / game.width, canvas.height / game.height);
    fit = {
      x: (canvas.width - game.width * scale) / 2,
      y: (canvas.height - game.height * scale) / 2,
      scale,
    };
    painted = false;
  }

  const layer = {
    // Before every frame. `visible` is false while something covers the whole picture.
    begin(visible) {
      if (stale || ratio !== density()) place();
      if (painted) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        painted = false;
      }
      canvas.hidden = !visible;
    },
    // Draws in the coordinates that `source` uses at this moment, including its camera.
    paint(source, draw) {
      if (source.canvas !== game) return draw(source);
      if (canvas.hidden) return;
      const m = source.getTransform();
      ctx.save();
      ctx.setTransform(fit.scale, 0, 0, fit.scale, fit.x, fit.y);
      ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
      ctx.globalAlpha = source.globalAlpha;
      draw(ctx);
      ctx.restore();
      painted = true;
    },
  };
  setTipLayer(layer);
  return layer;
}
