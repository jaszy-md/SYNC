import { button } from '../components/button.js';
import { Player } from '../../entities/player/createPlayer.js';
import { drawExterior } from '../../stages/stage03/stage03View.js';
import { mountTransitionVideo } from '../transitionVideo.js';
export function levelCompleteView(
  {
    title = 'LEVEL 1 COMPLETED',
    stages = ['Stage 01', 'Stage 02', 'Stage 03'],
    next = 'Ready for Level 2!',
  } = {},
  gems = {},
) {
  return (
    '<div class="sheet egypt-ending"><canvas id="level-ending-canvas" width="1200" height="660" aria-hidden="true"></canvas><div class="ending-copy"><p class="eyebrow">SYNC · ESCAPE CHAIN</p><h2>' +
    title +
    '</h2><div class="ending-stages">' +
    stages
      .map(
        (s, i) =>
          '<div style="--i:' +
          i +
          '"><span>' +
          ['⚙', '♧', '△'][i % 3] +
          '</span> ' +
          s +
          ' <b>✓</b></div>',
      )
      .join('') +
    '</div><p>Your next adventure awaits...</p><strong>' +
    next +
    '</strong><div class="ending-gems">' +
    ['blue', 'green', 'gold']
      .map(
        (c, i) =>
          '<span style="color:' +
          ['#74dfff', '#85edab', '#f4d276'][i] +
          '" aria-label="' +
          c +
          ': ' +
          !!gems[c] +
          '">' +
          (gems[c] ? '◆' : '◇') +
          '</span>',
      )
      .join('') +
    '</div>' +
    button('enter-destination', 'VERDER NAAR LEVEL 2', 'primary') +
    button('replay', 'Stage 3 opnieuw', 'ghost') +
    button('main-menu', 'Hoofdmenu', 'ghost') +
    '<p id="destination-status" aria-live="polite"></p></div></div>'
  );
}
export function secretEndingView(destination) {
  return (
    '<div class="sheet egypt-ending secret-ending"><canvas id="level-ending-canvas" width="1200" height="660" aria-hidden="true"></canvas><div class="ending-copy"><p class="eyebrow">THE GATE BETWEEN WORLDS</p><h2>ANOTHER WORLD</h2><p>De drie sterren hebben de weg naar Level 5 geopend.</p><div id="level-transition-video"><video playsinline controls hidden></video><div data-video-fallback hidden><p>Een nieuwe wereld wacht...</p><small>De reis kan verder zodra de volgende wereld is aangesloten.</small></div></div>' +
    (destination.enter ? button('enter-destination', 'GA VERDER NAAR LEVEL 5', 'primary') : '') +
    button('replay', 'Stage 3 opnieuw', 'ghost') +
    button('main-menu', 'Hoofdmenu', 'ghost') +
    '<p id="destination-status" aria-live="polite"></p></div></div>'
  );
}
export function animateEgyptEnding(root, characters, destination) {
  const canvas = root?.querySelector?.('#level-ending-canvas'),
    ctx = canvas?.getContext?.('2d');
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let frame,
    stopped = false;
  const start = performance.now();
  const crew = characters.map((c, id) => new Player(id, c, { x: 0, y: 0 }, {}));
  const draw = (now) => {
    if (stopped) return;
    const t = reduced ? 0 : (now - start) / 1000;
    if (ctx) {
      drawExterior(ctx, t);
      ctx.fillStyle = destination.route === 'alternate' ? '#162343bb' : '#0c1824bb';
      ctx.fillRect(0, 0, 1200, 660);
      for (let i = 0; i < 42; i++) {
        ctx.fillStyle = i % 2 ? '#ead28c' : '#76d7e7';
        ctx.fillRect(30 + ((i * 137 + t * 17) % 1150), 30 + ((i * 93 + t * 26) % 610), 3, 7);
      }
      crew.forEach((p, id) => {
        ctx.save();
        ctx.translate(800 + id * 110, 575 - Math.abs(Math.sin(t * 3 + id)) * 20);
        ctx.scale(1.6, 1.6);
        p.x = -14;
        p.y = -56;
        p.grounded = false;
        p.facing = id ? -1 : 1;
        p.draw(ctx);
        ctx.restore();
      });
    }
    if (!reduced) frame = requestAnimationFrame(draw);
  };
  if (ctx) frame = requestAnimationFrame(draw);
  const video =
    destination.route === 'alternate'
      ? mountTransitionVideo(root?.querySelector?.('#level-transition-video'), {
          src: destination.videoSrc ?? null,
        })
      : null;
  return {
    stop() {
      stopped = true;
      if (frame) cancelAnimationFrame(frame);
      video?.stop();
    },
  };
}
