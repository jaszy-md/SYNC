import { button } from '../components/button.js';
import { drawExterior } from '../../stages/stage03/stage03View.js';

export function egyptIntroView() {
  return (
    '<div class="sheet egypt-intro"><canvas id="jungle-intro-scene" width="1200" height="660" aria-hidden="true"></canvas><canvas id="jungle-intro-crew" hidden></canvas><div class="egypt-intro-copy"><p class="eyebrow">STAGE 02 COMPLETED!</p><h2>ANCIENT EGYPT</h2><p>De jungle maakt plaats voor zand.<br>Wat wacht er achter de oude piramide?</p>' +
    button('start-stage-3', 'START STAGE 3', 'primary') +
    '<div class="egypt-intro-links">' +
    button('replay', 'Stage 2 opnieuw', 'ghost') +
    button('main-menu', 'Hoofdmenu', 'ghost') +
    '</div></div></div>'
  );
}
export function animateEgyptIntro(scene) {
  const ctx = scene.getContext?.('2d');
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let frame,
    stopped = false,
    departure = null;
  const start = performance.now();
  const draw = (now) => {
    if (stopped) return;
    if (ctx) {
      drawExterior(ctx, reduced ? 0 : (now - start) / 1000);
      if (departure) {
        ctx.fillStyle = `rgba(12,20,26,${Math.min(1, (now - departure.at) / 600)})`;
        ctx.fillRect(0, 0, 1200, 660);
      }
    }
    if (departure && now - departure.at >= 600) {
      const finish = departure.finish;
      departure = null;
      finish();
      return;
    }
    if (!reduced || departure) frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  return {
    teleport(finish) {
      if (departure) return;
      departure = { finish, at: performance.now() };
      if (reduced) frame = requestAnimationFrame(draw);
    },
    stop() {
      stopped = true;
      cancelAnimationFrame(frame);
    },
  };
}
export function destinationView(destination) {
  const alternate = destination.route === 'alternate';
  return (
    '<div class="sheet egypt-finish"><p class="eyebrow">STAGE 03 COMPLETED!</p><h2>' +
    (alternate ? 'DE VERBORGEN ROUTE' : 'DE VOLGENDE SCHAKEL') +
    '</h2><p>' +
    (alternate
      ? 'De drie sterren hebben de weg naar Level 5 · Ancient Egypt geopend.'
      : 'Het portaal naar Level 2 is bereikt.') +
    '</p>' +
    (destination.enter
      ? button('enter-destination', 'GA VERDER', 'primary')
      : '<p>Jullie reis door de piramide is voltooid.</p>') +
    '<p id="destination-status" aria-live="polite"></p>' +
    button('replay', 'Stage 3 opnieuw', 'ghost') +
    button('main-menu', 'Hoofdmenu', 'ghost') +
    '</div>'
  );
}
