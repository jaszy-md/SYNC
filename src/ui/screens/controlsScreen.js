import { button } from '../components/button.js';
import { heading } from '../components/heading.js';
import { back } from '../components/backButton.js';

export function controlsView(rows, controlsTab, jungle = false, egypt = false) {
  return (
    '<div class="sheet narrow">' +
    heading('INPUT / HOW TO PLAY', 'Vind jullie ritme.') +
    '<div class="tabs">' +
    ['keyboard', 'gamepad']
      .map(
        (t) =>
          '<button id="tab-' +
          t +
          '" aria-pressed="' +
          (controlsTab === t) +
          '">' +
          (t === 'keyboard' ? 'Keyboard' : 'Gamepad') +
          '</button>',
      )
      .join('') +
    '</div>' +
    ('<div class="cards controls-grid">' +
      rows
        .map(
          (keys, i) =>
            '<div class="card">' +
            ('<h3>Player ' +
              (i + 1) +
              (egypt
                ? ' · ' + (i === 0 ? 'Ancient Knowledge' : 'Mechanical Strength')
                : jungle
                  ? ''
                  : ' · ' + (i === 0 ? 'Explorer' : 'Tech')) +
              '</h3>' +
              (keys
                ? keys
                    .map(
                      (key, j) =>
                        '<div class="control-row">' +
                        ('<span>' +
                          [
                            'Bewegen',
                            'Springen',
                            'Bukken',
                            'Interactie',
                            egypt ? 'Schieten (zonnestaf)' : 'Schieten (met gun)',
                            'Straal (handschoen)',
                          ][j] +
                          '</span>') +
                        ('<kbd>' + key + '</kbd>') +
                        '</div>',
                    )
                    .join('')
                : '<p class="device-status">Controller actief · Geen keyboardbesturing</p>') +
              '</div>'),
        )
        .join('') +
      '</div>') +
    ('<div class="connected-controller flow-info"><strong>Bediening & pauze</strong><span>' +
      (egypt
        ? 'Benader de Egyptische krachtsteen om jullie eigen rollen te ontvangen. Houd bij de ingang tegelijk interactie vast aan de hendel en het kettingwiel. Spring via de zwevende balken omhoog. Loop van een rand om af te dalen. Esc/Start opent het menu.'
        : jungle
          ? 'Open het menu via de Menu-knop, Esc of Start op je controller. In menu’s: D-pad/stick = navigeren, A = bevestigen, B = terug.'
          : controlsTab === 'keyboard'
            ? 'Pauze via de Menu-knop of Esc. Energy Blaster: WASD = F, pijltjes = rechter Ctrl. Bij de uitgang: samen E + Enter vasthouden.'
            : 'Gamepad: A = springen, B = bukken, X/□/Y = interactie. Met gun: X/□/Y of RT/R2/ZR = schieten en LB/L1/L = interactie. Start = Menu. In menu’s: D-pad/stick = navigeren, A = bevestigen, B = terug.') +
      '</span></div>') +
    ('<div class="actions">' + back() + button('save-controls', 'Opslaan', 'primary') + '</div>') +
    '</div>'
  );
}
