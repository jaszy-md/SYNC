import { inReach } from '../../shared/gate/forgottenGate.js';
import { overlaps } from '../../core/physics/collision.js';
import { gateSounds } from '../../shared/gate/gateAudio.js';
import { SOLAR } from './stage03Layout.js';
export const STAFF_STAND = SOLAR.staff;
export class SunStaff {
  owner = null;
  shots = [];
  readyAt = 0;
  flashUntil = 0;
  update(dt, stage, inputs) {
    if (
      this.owner === null &&
      stage.room === 'solar' &&
      inputs[0].interact &&
      inReach(stage.players[0], STAFF_STAND)
    ) {
      this.owner = 0;
      this.activatedAt = stage.time;
      stage.solar.wardUntil = stage.time + 8;
      stage.checkpoints = [
        { x: 150, y: 1680 },
        { x: 180, y: 1680 },
      ];
      stage.say(0, 'Een zonnestaf! Richt jij de spiegels? Ik stuur het licht.');
      gateSounds.magic();
    }
    const p = stage.players[this.owner],
      input = inputs[this.owner];
    if (p && input?.shoot && !stage.respawns[this.owner]?.active && stage.time >= this.readyAt) {
      const x = p.x + p.w / 2 + p.facing * 16,
        y = p.y + p.h * 0.45;
      const targets = stage.staffTargets?.() ?? [];
      const target = targets
        .filter(
          (t) =>
            ((t.x + t.w / 2 - x) * p.facing >= -8 ||
              Math.hypot(t.x + t.w / 2 - x, t.y + t.h / 2 - y) < 50) &&
            Math.hypot(t.x - x, t.y - y) < 620,
        )
        .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
      const dx = target ? target.x + target.w / 2 - x : p.facing,
        dy = target ? target.y + target.h / 2 - y : 0,
        len = Math.hypot(dx, dy) || 1;
      this.shots.push({ x, y, w: 8, h: 8, vx: (dx / len) * 620, vy: (dy / len) * 620, life: 1.5 });
      this.readyAt = stage.time + 0.45;
      this.flashUntil = stage.time + 0.12;
      gateSounds.magic();
    }
    this.shots = this.shots.filter((shot) => {
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      shot.life -= dt;
      const hit = (stage.staffTargets?.() ?? []).find((t) => overlaps(shot, t));
      if (hit) {
        stage.onStaffHit?.(hit);
        return false;
      }
      return shot.life > 0 && !stage.solids.some((s) => overlaps(shot, s));
    });
  }
}
