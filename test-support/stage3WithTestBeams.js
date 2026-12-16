import { Stage3 } from '../src/stages/stage03/stage03.js';
import { PLATFORMS } from '../src/stages/stage03/foundationLayout.js';
// Retain the full regression course without enabling it in the playable stage.
export class Stage3WithTestBeams extends Stage3 {
  constructor(characters, random, session, options = {}) {
    super(characters, random, session, { platforms: PLATFORMS, scalesEnabled: false, ...options });
  }
}
