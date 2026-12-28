import { ITEMS } from './inventory.js';

// The running game, kept in this browser tab so a refresh continues where the players were.
// Closing the tab or choosing the main menu ends it; a new visit always starts at the homepage.
const KEY = 'sync.run';
// Raise this when an older save no longer fits the game: it is then ignored.
const VERSION = 1;
const VIEWS = ['stage', 'intro', 'destination'];
const COLORS = ['blue', 'green', 'gold'];

function browserStorage() {
  try {
    return globalThis.sessionStorage;
  } catch {
    // Storage can be disabled; the game then simply starts from the homepage.
    return undefined;
  }
}

export function saveRun(run, storage = browserStorage()) {
  try {
    storage?.setItem(KEY, JSON.stringify({ ...run, version: VERSION }));
  } catch {
    /* Full or disabled storage must never interrupt the game. */
  }
}

export function clearRun(storage = browserStorage()) {
  try {
    storage?.removeItem(KEY);
  } catch {
    /* Nothing was saved either. */
  }
}

// Returns null for anything that is missing, broken or from another version.
// `launch` marks a run of one test command (npm run stage2 etc.), which only continues there.
export function readRun({ stages, characterCount, launch = null }, storage = browserStorage()) {
  try {
    const run = JSON.parse(storage?.getItem(KEY) ?? 'null');
    const validCharacter = (i) => Number.isInteger(i) && i >= 0 && i < characterCount;
    if (
      run?.version !== VERSION ||
      (run.launch ?? null) !== launch ||
      !VIEWS.includes(run.view) ||
      !stages.includes(run.stageId) ||
      run.selected?.length !== 2 ||
      !run.selected.every(validCharacter)
    )
      return null;
    return {
      view: run.view,
      stageId: run.stageId,
      route: run.route,
      selected: [...run.selected],
      progress: run.progress ?? {},
      session: {
        gems: Object.fromEntries(COLORS.map((color) => [color, run.session.gems[color] === true])),
        items: [0, 1].map((id) =>
          run.session.items[id].filter((item) => Object.hasOwn(ITEMS, item)),
        ),
      },
    };
  } catch {
    return null;
  }
}
