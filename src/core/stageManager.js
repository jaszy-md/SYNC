import { Stage1 } from '../stages/stage01/stage01.js';
import { Stage2 } from '../stages/stage02/stage02.js';
import { Stage3 } from '../stages/stage03/stage03.js';
import { createSessionState } from './gameState.js';
const stages = { 1: Stage1, 2: Stage2, 3: Stage3 };
export const AVAILABLE_STAGES = Object.freeze(Object.keys(stages).map(Number));
export class StageManager {
  constructor() {
    this.session = createSessionState();
  }
  load(id, characters) {
    const Stage = stages[id];
    if (!Stage) throw new Error(`Stage ${id} bestaat nog niet`);
    this.current = new Stage(characters, Math.random, this.session);
    return this.current;
  }
  // Continues a saved run: the last finished task counts, an unfinished one starts again.
  resume({ stageId, session, progress }, characters) {
    this.session = session;
    const stage = this.load(stageId, characters);
    stage.restoreProgress(progress);
    return stage;
  }
  newRun(id, characters) {
    this.session = createSessionState();
    return this.load(id, characters);
  }
}
