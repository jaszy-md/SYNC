import { completeView, animateJungleIntro } from './completeScreen.js';
import { button } from '../components/button.js';
import { drawExterior } from '../../stages/stage03/stage03View.js';

export function egyptIntroView() {
  return completeView()
    .replace('sheet jungle-intro', 'sheet jungle-intro egypt-intro')
    .replaceAll('start-stage-2', 'start-stage-3')
    .replaceAll('STAGE 1', 'STAGE 2')
    .replaceAll('Stage 1', 'Stage 2')
    .replace('START STAGE 2', 'START STAGE 3')
    .replace('diep verborgen in de jungle.', 'achter de poort van een eeuwenoude piramide.');
}
export function animateEgyptIntro(scene, crew, characters, app) {
  return animateJungleIntro(scene, crew, characters, app, {
    buttonId: '#start-stage-3',
    background: (ctx, _w, _h, time) => drawExterior(ctx, time),
  });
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
