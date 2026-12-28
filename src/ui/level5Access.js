import { assetUrl } from '../core/assetUrl.js';
export const LEVEL5_FILE = assetUrl('/assets/level5/level5.json');
const DEFAULTS = {
  code: 'VUL IN',
  uitleg: 'Geef deze code aan Maikel en Lucas',
  filmDeur: assetUrl('/assets/level5/deur.mp4'),
  filmWereld: assetUrl('/assets/level5/wereld.mp4'),
  beeldWereld: assetUrl('/assets/level5/wereld.jpg'),
};
// Code, text and film live in a loose JSON file, so they can be changed without touching code.
export async function loadLevel5(fetcher = globalThis.fetch) {
  try {
    const file = await (await fetcher(LEVEL5_FILE)).json();
    return Object.fromEntries(
      Object.entries(DEFAULTS).map(([key, value]) => [
        key,
        assetUrl(String(file[key] || value).trim()),
      ]),
    );
  } catch {
    return { ...DEFAULTS };
  }
}
const escape = (text) =>
  text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Own letters: the A is a pyramid, the O the sun, the S a cobra, the T a palm column.
const LETTERS = {
  A: ['M8 114L50 6L92 114M27 114H8M92 114H73', '<path class="gem" d="M50 62l11 15-11 15-11-15z"/>'],
  C: ['M88 30A45 54 0 1 0 88 90M88 18V36M88 84V102', ''],
  E: ['M20 8V112M20 8H82M20 60H66M20 112H82M82 2V18M66 52V68M82 102V118', ''],
  S: [
    'M80 30C70 2 20 6 22 36C24 64 80 56 80 86C80 116 26 118 16 92',
    '<path class="gold" d="M80 14c12 4 14 20 4 28-12-2-18-18-4-28z"/><circle class="gem" cx="82" cy="27" r="3.4"/>',
  ],
  T: ['M8 12H92M8 6V26M92 6V26M50 12V114M34 114H66M36 32L50 46L64 32', ''],
  O: [
    'M50 8A42 52 0 1 0 50 112A42 52 0 1 0 50 8',
    '<circle class="gold" cx="50" cy="60" r="15"/><circle class="gem" cx="50" cy="60" r="6"/>',
  ],
  L: ['M24 8V112M24 112H84M84 98V114M14 8H36', ''],
  V: ['M8 6L50 114L92 6M0 6H20M80 6H100', '<path class="gem" d="M50 28l11 15-11 15-11-15z"/>'],
  5: ['M80 10H30L25 54C48 40 86 50 84 80C82 116 32 120 16 96M80 4V20', ''],
};
const SIGNS = {
  eye: 'M0 10Q13 0 28 10Q14 19 0 10M14 6a4 4 0 1 0 .1 0M12 16L8 24M18 15Q20 23 27 21',
  water: 'M0 7l4-5 5 5 5-5 5 5 5-5 4 5M0 15l4-5 5 5 5-5 5 5 5-5 4 5M0 23l4-5 5 5 5-5 5 5 5-5 4 5',
  ankh: 'M14 12C4 6 8 0 14 0S24 6 14 12V24M5 13H23',
  sun: 'M14 2a10 10 0 1 0 .1 0M14 9a3 3 0 1 0 .1 0',
  pyramid: 'M14 1L28 23H0ZM14 1L18 23M6 14H22',
};
let drawn = 0;
export function ancientWord(word) {
  return (
    '<span class="ancient-word" aria-hidden="true">' +
    [...word]
      .map((letter) => {
        const [line, extra] = LETTERS[letter];
        return (
          `<svg viewBox="-8 -8 116 136" style="--i:${drawn++}"><path class="cut" d="${line}"/>` +
          `<path class="edge" d="${line}"/><path class="face" d="${line}"/>` +
          `<path class="shine" d="${line}"/>${extra}</svg>`
        );
      })
      .join('') +
    '</span>'
  );
}
function tablet({ code, uitleg }) {
  const frieze =
    '<svg class="tablet-frieze" viewBox="0 0 320 28" aria-hidden="true">' +
    ['eye', 'water', 'ankh', 'sun', 'pyramid', 'ankh', 'water', 'eye']
      .map((sign, i) => `<path transform="translate(${i * 40 + 6} 2)" d="${SIGNS[sign]}"/>`)
      .join('') +
    '</svg>';
  const parts = code
    .split(/\s+/)
    .map(
      (part) =>
        `<span class="code-part">${[...part].map((c) => `<b>${escape(c)}</b>`).join('')}</span>`,
    )
    .join('');
  return (
    frieze +
    `<p class="tablet-code" aria-label="Code: ${escape(code)}">${parts}</p>` +
    `<p class="tablet-note">${escape(uitleg)}</p>` +
    frieze
  );
}
export function level5AccessView(buttons, config = DEFAULTS) {
  drawn = 0;
  return (
    '<section class="level5-access"><svg width="0" height="0" aria-hidden="true"><defs>' +
    '<linearGradient id="ancient-gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="120"><stop offset="0" stop-color="#fff4c4"/><stop offset=".38" stop-color="#f0c35a"/><stop offset=".55" stop-color="#b9782a"/><stop offset=".62" stop-color="#ffe08a"/><stop offset="1" stop-color="#9c5f1e"/></linearGradient></defs></svg>' +
    '<h2 aria-label="Access to Level 5"><span class="ancient-line small">' +
    ancientWord('ACCESS') +
    ancientWord('TO') +
    '</span><span class="ancient-line">' +
    ancientWord('LEVEL') +
    ancientWord('5') +
    `</span></h2><div class="code-tablet">${tablet(config)}</div>` +
    `<div class="access-buttons">${buttons}</div>` +
    '<p id="destination-status" aria-live="polite"></p></section>'
  );
}
export async function fillCodeTablet(root, load = loadLevel5) {
  const config = await load(),
    node = root?.querySelector?.('.code-tablet');
  if (node) node.innerHTML = tablet(config);
}
