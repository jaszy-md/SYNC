import { overlaps } from '../../../core/physics/collision.js';
import { giveItem, itemOwner } from '../../../core/inventory.js';
import { gateSounds } from '../../../shared/gate/gateAudio.js';

const COOLDOWN = 0.45,
  SPEED = 620,
  AIM_RANGE = 620;
export const STAFF_ITEM = 'sun-staff';

// The staff itself lives in the session, so later levels know who carries it.
export class TombStaff {
  shots = [];
  readyAt = 0;
  flashAt = -Infinity;
  constructor(session) {
    this.session = session;
  }
  get owner() {
    return itemOwner(this.session, STAFF_ITEM);
  }
  take(id) {
    giveItem(this.session, id, STAFF_ITEM);
  }
  muzzle(p) {
    return { x: p.x + p.w / 2 + p.facing * 22, y: p.y + p.h * 0.3 };
  }
  // `breakables` never attract the aim; `onBreak` tells whether the shot stops there.
  update(dt, s, inputs, { targets, blockers, breakables = [], onBreak }) {
    const p = s.players[this.owner];
    if (
      p &&
      inputs[p.id]?.shoot &&
      !s.respawns[p.id]?.active &&
      s.time >= this.readyAt &&
      this.shots.length < 12
    ) {
      const { x, y } = this.muzzle(p);
      const middle = (t) => {
        // Lead a target that moves, or no shot would ever reach a rolling saw.
        const at = { x: t.x + t.w / 2, y: t.y + t.h / 2 };
        at.x += (t.vx ?? 0) * (Math.hypot(at.x - x, at.y - y) / SPEED);
        return at;
      };
      // Aim help in the walking direction only: turning around stays the player's job.
      const aim = targets
        .map(middle)
        .filter((t) => (t.x - x) * p.facing > -10 && Math.hypot(t.x - x, t.y - y) < AIM_RANGE)
        .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
      const dx = aim ? aim.x - x : p.facing,
        dy = aim ? aim.y - y : 0,
        length = Math.hypot(dx, dy) || 1;
      this.shots.push({
        x: x - 5,
        y: y - 5,
        w: 10,
        h: 10,
        vx: (dx / length) * SPEED,
        vy: (dy / length) * SPEED,
        life: 1.6,
      });
      this.readyAt = s.time + COOLDOWN;
      this.flashAt = s.time;
      p.shootPoseMs = 300;
      gateSounds.magic();
    }
    this.shots = this.shots.filter((shot) => {
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      shot.life -= dt;
      const pot = breakables.find((t) => overlaps(shot, t));
      if (pot && onBreak(pot)) return false;
      const target = targets.find((t) => overlaps(shot, t));
      if (target) {
        target.hit();
        return false;
      }
      return shot.life > 0 && !blockers.some((r) => overlaps(shot, r));
    });
  }
}
