import { button } from '../components/button.js';
import { heading } from '../components/heading.js';

export function pauseView(stageId = 1, autoplay = false, task = null) {
  const jungle = stageId === 2;
  return (
    '<div class="sheet narrow">' +
    heading('TAKE A BREATHER', 'Even uit de sync.', 'De wereld wacht op jullie.') +
    '<div class="pause-grid">' +
    button('resume', '▶ Verder spelen<small>Terug naar jullie verbinding</small>', 'primary') +
    button(
      'autoplay',
      autoplay
        ? '■ Autoplay stoppen<small>Zelf verder spelen</small>'
        : `▶ Autoplay<small>Vanaf ${stageId === 3 ? 'de ingang' : 'het begin'} automatisch alle taken uitspelen</small>`,
    ) +
    button(
      'skip-task',
      `Task overslaan<small>${task ? `Nu voltooien: ${task}` : 'Even wachten, er loopt nog iets'}</small>`,
    ) +
    button('skip-level', 'Level overslaan<small>Met code, telt mee met diamant</small>') +
    button('controls', 'Controls<small>Keyboard & gamepad</small>') +
    button('controllers', 'Controllerstatus<small>Verbinding en spelerkoppeling</small>') +
    button(
      'restart',
      `Stage opnieuw<small>${jungle ? 'Begin opnieuw aan de rand van de jungle' : 'Zet de energiecel terug bij de start'}</small>`,
    ) +
    button('main-menu', 'Naar hoofdmenu<small>Verlaat deze ronde</small>') +
    '</div>' +
    '</div>'
  );
}
