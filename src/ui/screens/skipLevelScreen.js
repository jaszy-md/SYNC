import { button } from '../components/button.js';
import { heading } from '../components/heading.js';

export function skipLevelView(stageId, codeIsSet = true) {
  return (
    '<div class="sheet narrow">' +
    heading(
      `STAGE ${stageId} / OVERSLAAN`,
      'Vul de code in.',
      'De stage telt dan als uitgespeeld, met diamant.',
    ) +
    '<input id="skip-code" class="skip-code" type="text" maxlength="64" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Code om deze stage over te slaan" aria-describedby="skip-message">' +
    '<p id="skip-message" class="inline-message" role="status">' +
    (codeIsSet ? '' : 'Er is nog geen code ingesteld. Dat kan met npm run skipcode.') +
    '</p><div class="actions">' +
    button('panel-back', '← Terug', 'ghost') +
    button('skip-confirm', 'Stage overslaan →', 'primary') +
    '</div></div>'
  );
}
