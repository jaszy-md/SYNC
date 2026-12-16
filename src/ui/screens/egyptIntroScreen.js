import { levelCompleteView, secretEndingView } from './egyptEndingScreen.js';
import { completeView, animateJungleIntro } from './completeScreen.js';
import { drawEgyptBackdrop } from '../../stages/stage03/egyptMenuBackdrop.js';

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
    background: drawEgyptBackdrop,
  });
}
export function destinationView(destination) {
  return destination.route === 'alternate'
    ? secretEndingView(destination)
    : levelCompleteView({}, destination.gems);
}
