import { Autoplay, centerX, feet, standsOn } from '../../core/autoplay.js';
import { HAMMER_STORAGE, MATERIALS } from '../../shared/crafting/craftingConfig.js';
import { hammerActionPoint } from './crafting/hammerInteraction.js';
import { MAZE_EXIT, MAZE_MAP, MAZE_RUNES, ORIGIN_Y, TILE } from './maze/diamondMaze.js';
import { AGILITY, STRENGTH } from '../../shared/powers/ancientEnergy.js';
import { CROSSING, GATE, LAND, WIND_TEMPLE } from './stage02Layout.js';
import { TOOLS } from './windTemple/unclogTask.js';

const clampAxis = (value) => Math.max(-1, Math.min(1, value));
const columnX = (column) => column * TILE + TILE / 2;
const TOP_CORRIDOR = 3;
const CORRIDOR = 7;
const WALK_SPEED = 240;
const AIM_SPEED = 0.6;
const CRAFT_SPEED = 1;
const CRAFT_PAUSE = 16; // simulation steps after each click
const BEETLE_SPEED = 52;

// Plays all of Stage 2: the crossing, the secret gate and diamond maze, and the wind temple.
// A few typical mistakes are made on purpose, so the viewer sees why the right way is needed.
export class Stage2Autoplay extends Autoplay {
  *route() {
    yield* this.jumpTooFar();
    yield* this.swing();
    yield* this.slipFromVine();
    yield* this.craft();
    yield* this.crossPlanks();
    if (!this.stage.session.gems.green) {
      yield* this.jumpIntoChasm();
      yield* this.openGate();
      yield* this.solveMaze();
    }
    yield* this.cleanPipe();
    yield* this.climbTemple();
    yield* this.enterPortal();
  }

  // Waits for the entry portal of a new section; the world stands still while it plays.
  *arrive(section) {
    yield* this.until(() => this.stage.section === section);
    yield* this.until(() => this.stage.players.every((player) => player.grounded));
  }

  *climbLow(id) {
    yield* this.walk(id, LAND.low.x - 24);
    yield* this.leap(id, LAND.low, LAND.low.x + 30);
  }

  // Waits until the player has sunk into the quicksand and stands at the start again.
  *sinkAndReturn(id, label) {
    const { stage } = this;
    yield* this.until(() => stage.sinking[id]);
    this.label = label;
    yield* this.until(
      () => !stage.sinking[id] && !stage.respawns[id] && stage.players[id].grounded,
    );
    yield* this.wait(1.4);
  }

  *jumpTooFar() {
    yield* this.explain('Fout voorbeeld: zonder hulpmiddel over het drijfzand springen');
    yield* this.climbLow(STRENGTH);
    yield* this.wait(0.5);
    const edge = LAND.low.x + LAND.low.w;
    yield* this.hold(STRENGTH, { move: 1 }, () => centerX(this.player(STRENGTH)) > edge - 4);
    this.inputs[STRENGTH].jump = true;
    const sinking = () => this.stage.sinking[STRENGTH];
    yield* this.hold(STRENGTH, { move: 1 }, sinking);
    yield* this.sinkAndReturn(STRENGTH, 'Te ver: Speler 2 zakt weg en verliest een leven');
  }

  // Jumps towards the vine and grabs it as soon as the grip is within reach.
  *grabVine(id) {
    const { vine } = this.stage;
    yield* this.climbLow(id);
    yield* this.walk(id, LAND.low.x + 52);
    yield* this.wait(0.5);
    this.inputs[id].jump = true;
    while (vine.occupant !== this.player(id)) {
      this.inputs[id].move = 1;
      this.inputs[id].interact = vine.distanceToGrip(this.player(id)) <= vine.reach;
      yield;
    }
  }

  *slipFromVine() {
    yield* this.explain('Fout voorbeeld: Speler 1 probeert dezelfde liaan');
    yield* this.grabVine(AGILITY);
    yield* this.hold(AGILITY, { move: 1 }, () => this.stage.sinking[AGILITY]);
    yield* this.sinkAndReturn(
      AGILITY,
      'Speler 1 kan zich niet vasthouden en valt in het drijfzand',
    );
    yield* this.explain('Daarom bouwt Speler 2 een plankbrug voor Speler 1', 2.2);
  }

  *swing() {
    const { vine } = this.stage;
    this.label = 'Speler 2 is sterk genoeg voor de liaan';
    yield* this.grabVine(STRENGTH);
    yield* this.hold(STRENGTH, { move: 1 }, () => vine.angle > 0.25 && vine.angularVelocity > 0.35);
    yield* this.leap(STRENGTH, LAND.lower);
  }

  *craft() {
    const { crafting, plank } = this.stage;
    this.label = 'Planken in elkaar zetten';
    yield* this.walk(STRENGTH, centerX(MATERIALS) - 20);
    yield* this.press(STRENGTH);
    let pause = 0;
    while (crafting.state !== 'delivered') {
      const command = this.craftCommand();
      // Every click is followed by a short pause, which also releases the button.
      pause = Math.max(0, pause - 1);
      if (pause) Object.assign(command, { x: 0, y: 0, primary: false });
      else if (command.primary) pause = CRAFT_PAUSE;
      this.inputs[STRENGTH].crafting = command;
      yield;
    }
    this.label = 'De planken neerleggen';
    yield* this.until(() => plank.state === 'placed' && !plank.auto);
  }

  craftCommand() {
    const { crafting } = this.stage;
    const { hammer, cursor } = crafting;
    const command = {
      player: STRENGTH,
      method: this.player(STRENGTH).inputMethod ?? { type: 'keyboard', layout: 1 },
      x: 0,
      y: 0,
      primary: false,
    };
    const target =
      crafting.state === 'hammer'
        ? hammer.selected
          ? hammerActionPoint(hammer)
          : HAMMER_STORAGE
        : (crafting.drag?.part.target ??
          crafting.parts.find((part) => part.phase === crafting.state && !part.placed));
    if (!crafting.visible || !target || hammer.strike || hammer.transition) return command;
    const dx = target.x - cursor.x;
    const dy = target.y - cursor.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 0.5) return { ...command, primary: true };
    // Slow down in the last steps: the nails are only a few pixels wide.
    const strength = Math.min(CRAFT_SPEED, Math.max(0.1, distance / 4));
    return { ...command, x: (dx / distance) * strength, y: (dy / distance) * strength };
  }

  *crossPlanks() {
    const { plank } = this.stage;
    yield* this.explain('Over de planken komt Speler 1 wel veilig aan de overkant');
    yield* this.walk(AGILITY, LAND.low.x - 24);
    yield* this.leap(AGILITY, LAND.low, LAND.low.x + 30);
    yield* this.together(
      this.walk(AGILITY, LAND.lower.x + 46),
      this.walk(STRENGTH, LAND.lower.x + 74),
    );
    yield* this.until(() => plank.safeCheckpoint);
    yield* this.leap(STRENGTH, LAND.nearBank, LAND.nearBank.x + 70);
    yield* this.walk(AGILITY, LAND.lower.x + 74);
    yield* this.leap(AGILITY, LAND.nearBank, LAND.nearBank.x + 30);
  }

  *jumpIntoChasm() {
    const { stage } = this;
    yield* this.explain('Er ontbreekt een brug: samen in de diepte springen');
    yield* this.walk(STRENGTH, LAND.nearBank.x + 90);
    yield* this.walk(AGILITY, CROSSING.left - 20);
    this.inputs[AGILITY].jump = true;
    yield* this.hold(AGILITY, { move: 1 }, () => stage.chasm.fallen[AGILITY]);
    // The partner jumps after them on their own, exactly as in normal play.
    yield* this.arrive('gate');
  }

  *openGate() {
    const { stage } = this;
    const { gate } = stage;
    this.label = 'Fout voorbeeld: Speler 1 wil het blok verschuiven';
    yield* this.hold(
      AGILITY,
      { move: this.pace },
      () => gate.target(this.player(AGILITY)) === 'block',
    );
    yield* this.press(AGILITY);
    yield* this.explain('Te zwaar voor Speler 1, dit is werk voor Speler 2');
    yield* this.walk(AGILITY, GATE.lever.x - 20);
    yield* this.hold(STRENGTH, { move: 1 }, () => gate.target(this.player(STRENGTH)) === 'block');
    yield* this.press(STRENGTH);
    yield* this.until(() => gate.blockMoved);
    this.label = 'De rune maakt Speler 1 klein genoeg voor de tunnel';
    yield* this.walk(AGILITY, centerX(GATE.rune));
    yield* this.press(AGILITY);
    yield* this.until(() => gate.size.phase === 'small');
    yield* this.together(
      this.walk(AGILITY, centerX(GATE.lock), { jump: false }),
      this.walk(STRENGTH, centerX(GATE.lever)),
    );
    yield* this.until(() => gate.size.phase === 'normal');
    this.label = 'Fout voorbeeld: alleen Speler 1 houdt het slot vast';
    const alone = this.wait(2.4);
    yield* this.hold(AGILITY, { interactHeld: true }, () => alone.next().done);
    yield* this.explain('De poort opent alleen als jullie tegelijk vasthouden');
    this.label = 'Nu samen: hendel en slot tegelijk';
    yield* this.holdTogether(() => gate.door.state !== 'locked');
    yield* this.until(() => gate.door.state === 'open');
    this.label = 'Door het portaal naar het doolhof';
    yield* this.together(
      this.stepIntoGate(
        AGILITY,
        GATE.foundation.x + GATE.foundation.w + 24,
        centerX(GATE.door) + 20,
      ),
      this.stepIntoGate(STRENGTH, GATE.foundation.x - 24, centerX(GATE.door) - 20),
    );
    yield* this.arrive('maze');
  }

  *stepIntoGate(id, start, x) {
    yield* this.walk(id, start);
    yield* this.leap(id, GATE.foundation, x);
    yield* this.walk(id, x);
    yield* this.press(id);
  }

  row(player) {
    return Math.floor((feet(player) - 1 - ORIGIN_Y) / TILE);
  }

  // A beetle on the same floor that would touch the player within a moment, at walking speed.
  // Jumping right then puts the feet above it, so the player lands on top or passes over it.
  beetleClose(player, move) {
    return this.stage.maze.enemies.some((enemy) => {
      if (!enemy.alive || Math.abs(feet(enemy) - feet(player)) > 4) return false;
      const gap = centerX(enemy) - centerX(player);
      const closing = (move * WALK_SPEED - enemy.dir * BEETLE_SPEED) * Math.sign(gap);
      const contact = (Math.abs(gap) - (player.w + enemy.w) / 2 + 4) / closing;
      return closing > 0 && contact > 0.04 && contact < 0.12;
    });
  }

  // In the maze both players, also the waiting one, jump on beetles that come too close.
  sample() {
    const inputs = super.sample();
    const { section, maze } = this.stage;
    if (section === 'maze' && !maze.result)
      for (const player of this.stage.players) {
        const input = inputs[player.id];
        if (!maze.exited.has(player.id) && !input.crouch)
          input.jump ||= this.beetleClose(player, input.move);
      }
    return inputs;
  }

  // Walks to a maze column: digs through dirt and jumps over steps.
  *column(id, column) {
    let lastX = null;
    let blocked = 0;
    while (true) {
      const player = this.player(id);
      const distance = columnX(column) - centerX(player);
      if (Math.abs(distance) < 3 && player.grounded) return;
      const move = Math.abs(distance) < 3 ? 0 : Math.sign(distance) * this.pace;
      blocked =
        lastX !== null && player.grounded && Math.abs(player.x - lastX) < 0.01 ? blocked + 1 : 0;
      lastX = player.x;
      Object.assign(this.inputs[id], {
        move,
        jump: blocked > 3,
      });
      yield;
    }
  }

  // Crouches to dig through the floor until the player lands on the given row.
  *digDown(id, row) {
    yield* this.hold(id, { crouch: true }, () => this.row(this.player(id)) >= row);
    yield* this.until(() => this.player(id).grounded);
  }

  *jumpFor(id, condition) {
    while (!condition()) {
      this.inputs[id].jump = this.player(id).grounded;
      yield;
    }
    yield* this.until(() => this.player(id).grounded);
  }

  *shrinkInMaze(rune) {
    const { maze } = this.stage;
    yield* this.column(AGILITY, Math.floor(centerX(rune) / TILE));
    yield* this.press(AGILITY);
    yield* this.until(() => maze.size.phase === 'small');
  }

  *solveMaze() {
    const { maze } = this.stage;
    const [nearRune, farRune] = MAZE_RUNES;
    const boulder = maze.boulders.find((b) => b.r === CORRIDOR);
    const dirtColumn = MAZE_MAP[TOP_CORRIDOR + 1].indexOf('.');
    this.label = 'Naar beneden graven';
    for (const id of [STRENGTH, AGILITY]) {
      yield* this.column(id, dirtColumn);
      yield* this.digDown(id, CORRIDOR);
      if (id === STRENGTH) yield* this.column(id, boulder.c + 1);
    }
    this.label = 'Het rotsblok wegduwen';
    while (boulder.r === CORRIDOR || boulder.state !== 'rest') {
      if (boulder.r === CORRIDOR && boulder.state === 'rest') this.inputs[STRENGTH].move = -1;
      yield;
    }
    this.label = 'De groene diamant pakken';
    yield* this.shrinkInMaze(nearRune);
    const coins = maze.coinsFound;
    yield* this.column(AGILITY, 26);
    yield* this.until(() => maze.size.phase === 'normal');
    yield* this.jumpFor(AGILITY, () => maze.coinsFound > coins);
    yield* this.hold(AGILITY, { move: 1 }, () => maze.diamond.carrier === AGILITY);
    yield* this.shrinkInMaze(farRune);
    yield* this.column(AGILITY, 21);
    yield* this.until(() => maze.size.phase === 'normal');
    this.label = 'Het zand laten stromen';
    yield* this.column(AGILITY, 7);
    yield* this.jumpFor(AGILITY, () => !maze.tile(7, 5));
    yield* this.column(AGILITY, 9);
    yield* this.wait(3);
    this.label = 'De sleutel halen';
    yield* this.column(AGILITY, 3);
    yield* this.until(() => !maze.key.hidden);
    yield* this.column(AGILITY, 2);
    yield* this.until(() => maze.key.carrier === AGILITY);
    yield* this.column(STRENGTH, 3);
    yield* this.digDown(AGILITY, 14);
    this.label = 'Het rooster openen';
    yield* this.column(AGILITY, Math.floor(MAZE_EXIT.x / TILE));
    yield* this.press(AGILITY);
    yield* this.until(() => maze.exited.has(AGILITY));
    yield* this.column(STRENGTH, 2);
    yield* this.digDown(STRENGTH, 14);
    while (!maze.exited.has(STRENGTH)) {
      const distance = centerX(MAZE_EXIT) - centerX(this.player(STRENGTH));
      this.inputs[STRENGTH].move = Math.abs(distance) < 3 ? 0 : Math.sign(distance);
      yield;
    }
    yield* this.arrive('crossing');
    yield* this.until(() => this.stage.session.gems.green);
  }

  *cleanPipe() {
    const { temple } = this.stage;
    const { rune, mouth } = WIND_TEMPLE;
    this.label = 'Speler 1 maakt zich klein voor de luchtbuis';
    yield* this.until(() => this.stage.powers.granted && !this.stage.demo);
    yield* this.walk(STRENGTH, LAND.nearBank.x + 30);
    yield* this.walk(AGILITY, centerX(rune));
    yield* this.press(AGILITY);
    yield* this.until(() => temple.size.phase === 'small');
    yield* this.walk(AGILITY, centerX(mouth));
    yield* this.hold(AGILITY, { crouch: true }, () => temple.entry !== null);
    yield* this.until(() => temple.unclog.visible);
    yield* this.explain('Speler 2 houdt het touw stil, Speler 1 maakt schoon');
    this.wrongToolTime = 2.2;
    while (temple.unclog.visible) {
      this.cleanPlug(temple.unclog);
      yield;
    }
  }

  // Strength lowers the rope and keeps it still; Agility aims with the tool each blob needs.
  cleanPlug(task) {
    const { blocker } = task;
    const drop = (blocker?.depth ?? 0) - task.rope;
    Object.assign(this.inputs[STRENGTH], { crouch: drop > 2, up: drop < -2 });
    const blob = blocker?.blobs.find((candidate) => candidate.dirt > 0);
    if (!blob) return;
    const spray = blob.kind === 'slime' || (blob.kind === 'crust' && blob.wet < 1);
    const wrongTool = TOOLS[task.tool] !== (spray ? 'spray' : 'borstel');
    const dx = blob.x - task.aim.x;
    const dy = blob.y - task.aim.y;
    const working = Math.abs(drop) <= 2 && Math.hypot(dx, dy) < 6;
    // The first wrong tool is tried for a while: the game then tells which one is needed.
    const trying = wrongTool && this.wrongToolTime > 0;
    if (trying && working) this.wrongToolTime -= 1 / 120;
    this.label = trying
      ? 'Fout voorbeeld: bladeren wegspuiten met de spray'
      : 'Voor elk soort vuil het juiste gereedschap kiezen';
    Object.assign(this.inputs[AGILITY], {
      crafting: {
        x: clampAxis(dx / 40) * AIM_SPEED,
        y: clampAxis(dy / 40) * AIM_SPEED,
        cancel: wrongTool && !trying,
      },
      interactHeld: working && (trying || !wrongTool),
    });
  }

  *climbTemple() {
    const { temple } = this.stage;
    const { ledgeB, ledge, beam, lier, rope, vents } = WIND_TEMPLE;
    const agile = () => this.player(AGILITY);
    const [, wallVent] = vents;
    this.label = 'Op de wind naar de tempel';
    yield* this.until(() => feet(agile()) <= ledgeB.y);
    yield* this.walk(AGILITY, ledgeB.x + 60);
    // Off the stepping stone into the second current, up, and over to the temple ledge.
    yield* this.hold(AGILITY, { move: 1 }, () => centerX(agile()) >= centerX(wallVent.current));
    yield* this.until(() => feet(agile()) <= ledge.y - 8);
    yield* this.hold(AGILITY, { move: 1 }, () => standsOn(agile(), ledge));
    yield* this.until(() => temple.size.phase === 'normal');
    yield* this.walk(AGILITY, ledge.x + 22);
    yield* this.leap(AGILITY, beam, beam.x + beam.w - 24);
    yield* this.walk(AGILITY, centerX(lier) + 8);
    this.label = 'Het touw laten zakken en optrekken';
    yield* this.press(AGILITY);
    yield* this.until(() => temple.rope.state === 'down');
    yield* this.walk(STRENGTH, rope.x);
    yield* this.press(STRENGTH);
    yield* this.hold(AGILITY, { interactHeld: true }, () => standsOn(this.player(STRENGTH), beam));
  }

  *enterPortal() {
    const { temple } = this.stage;
    const { ledge, portal } = WIND_TEMPLE;
    this.label = 'Samen door het portaal';
    yield* this.together(this.walk(STRENGTH, ledge.x + 60), this.walk(AGILITY, ledge.x + 30));
    yield* this.until(() => temple.portalOpenAt !== null);
    for (const id of [STRENGTH, AGILITY]) {
      yield* this.walk(id, centerX(portal));
      yield* this.press(id);
    }
    yield* this.until(() => temple.doneAt !== null);
  }
}
