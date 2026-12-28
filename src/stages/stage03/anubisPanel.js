import { benchFrame, CLOSE, contains } from '../../shared/crafting/craftingConfig.js';
import { CRAFT_UI } from '../../shared/crafting/visualConfig.js';
import { AnubisBalance } from './anubisBalance.js';
import { SCALE_ITEMS, ANUBIS, scaleHome, scalePan, balancedSelections } from './anubisConfig.js';
import { drawAnubisPanel } from './anubisView.js';
import { gateSounds } from '../../shared/gate/gateAudio.js';
export class AnubisPanel {
  constructor(onSolved, items = SCALE_ITEMS) {
    this.kind = 'anubis';
    this.owner = null;
    this.owners = [0, 1];
    this.visible = false;
    this.onSolved = onSolved;
    this.balance = new AnubisBalance(items);
    this.cursors = [
      { x: 70, y: 145 },
      { x: 760, y: 145 },
    ];
    this.methods = [null, null];
    this.impacts = [];
    this.pending = [];
    this.age = 0;
    this.openAge = 0;
    this.errors = [0, 0];
    this.pointerOwner = 0;
    this.notified = false;
    this.positions = this.balance.items.map((list, owner) =>
      list.map((_, i) => ({ ...scaleHome(owner, i) })),
    );
    this.sizes = this.balance.items.map((list) => list.map(() => 66));
    this.solution = balancedSelections(items);
  }
  get busy() {
    return this.visible;
  }
  open() {
    if (!this.notified) {
      this.visible = true;
      this.openAge = 0;
    }
  }
  close() {
    if (this.balance.state === 'playing') {
      this.cancelPointer();
      this.visible = false;
    }
  }
  cancelPointer(owner) {
    const ids = owner === undefined ? this.owners : [owner];
    for (const id of ids) this.balance.cancel(id);
    this.pending = this.pending.filter((id) => !ids.includes(id));
  }
  itemAt(id, c = this.cursors[id]) {
    return this.balance.items[id]
      .filter(
        (item) =>
          Math.hypot(
            c.x - this.positions[id][item.index].x,
            c.y - this.positions[id][item.index].y,
          ) < (item.placed ? 20 : 38),
      )
      .sort(
        (a, b) =>
          Math.hypot(c.x - this.positions[id][a.index].x, c.y - this.positions[id][a.index].y) -
          Math.hypot(c.x - this.positions[id][b.index].x, c.y - this.positions[id][b.index].y),
      )[0];
  }
  pointerMove(p) {
    const id = p.x < 480 ? 0 : 1;
    this.pointerOwner = id;
    this.cursors[id] = {
      x: Math.max(id ? 505 : 35, Math.min(id ? 925 : 455, p.x)),
      y: Math.max(85, Math.min(430, p.y)),
    };
  }
  pointerDown(p) {
    if (contains(p, CLOSE)) {
      this.close();
      return;
    }
    this.pointerMove(p);
    this.pending.push(this.pointerOwner);
  }
  click(id) {
    const c = this.cursors[id],
      pan = scalePan(id, this.balance.angle),
      held = this.balance.held[id];
    if (held) {
      if (Math.hypot(c.x - pan.x, c.y - pan.y) < 70) this.balance.place(id, true);
      else if (c.x < (id ? 930 : 290) && c.x > (id ? 670 : 30)) this.balance.place(id, false);
      else {
        this.errors[id] = 0.5;
        return;
      }
    } else {
      const item = this.itemAt(id);
      if (!item || !this.balance.pick(id, item.index)) return;
    }
    this.impacts.push({ owner: id, x: c.x, y: c.y, age: 0 });
    this.balance.velocity += (id ? 1 : -1) * 0.025;
    gateSounds.stone(0.07);
  }
  update(dt, _stage, actions) {
    this.age += dt;
    this.openAge += dt;
    this.impacts = this.impacts.filter((v) => (v.age += dt) < 0.55);
    const was = this.balance.state;
    for (const id of this.owners) {
      const c = actions[id]?.crafting ?? {};
      this.methods[id] = c.method ?? this.methods[id];
      this.errors[id] = Math.max(0, this.errors[id] - dt);
      if (c.close) {
        this.close();
        return;
      }
      if (this.balance.state !== 'playing') continue;
      const p = this.cursors[id];
      p.x = Math.max(id ? 505 : 35, Math.min(id ? 925 : 455, p.x + (c.x ?? 0) * dt * 320));
      p.y = Math.max(85, Math.min(430, p.y + (c.y ?? 0) * dt * 320));
      if (c.cancel) this.balance.cancel(id);
      if (c.primary || this.pending.includes(id)) this.click(id);
    }
    this.pending = [];
    this.balance.update(dt);
    if (was === 'playing' && this.balance.state === 'sync') gateSounds.magic();
    for (const id of this.owners) {
      const placed = this.balance.items[id].filter((p) => p.placed),
        pan = scalePan(id, this.balance.angle);
      for (const item of this.balance.items[id]) {
        const n = placed.indexOf(item),
          held = this.balance.held[id]?.item === item;
        const target = held
          ? this.cursors[id]
          : item.placed
            ? { x: pan.x + ((n % 3) - 1) * 25, y: pan.y - 9 - Math.floor(n / 3) * 26 }
            : scaleHome(id, item.index);
        const p = this.positions[id][item.index],
          follow = 1 - Math.exp(-dt * 16);
        this.sizes[id][item.index] +=
          ((held ? 60 : item.placed ? 28 : 66) - this.sizes[id][item.index]) * follow;
        p.x += (target.x - p.x) * follow;
        p.y += (target.y - p.y) * follow;
      }
    }
    if (
      this.balance.state === 'sync' &&
      this.balance.syncAge >= ANUBIS.syncTime &&
      !this.notified
    ) {
      this.notified = true;
      this.visible = false;
      this.onSolved();
    }
  }
  autoplayActions() {
    return this.owners.map((id) => {
      if (this.balance.state !== 'playing') return {};
      const list = this.solution?.[id] ?? [],
        held = this.balance.held[id];
      const extra = this.balance.items[id].find(
        (item) => item.placed && !list.includes(item.index),
      );
      const next = list.find((i) => !this.balance.items[id][i].placed);
      let target;
      if (held)
        target = list.includes(held.item.index)
          ? scalePan(id, this.balance.angle)
          : scaleHome(id, held.item.index);
      else if (extra) target = this.positions[id][extra.index];
      else if (next !== undefined) target = scaleHome(id, next);
      else return {};
      const p = this.cursors[id],
        d = Math.hypot(target.x - p.x, target.y - p.y);
      return {
        crafting: {
          x: d > 5 ? (target.x - p.x) / d : 0,
          y: d > 5 ? (target.y - p.y) / d : 0,
          primary: d <= 5,
        },
      };
    });
  }
  draw(ctx, stage) {
    if (!this.visible) return;
    const f = benchFrame({ width: ctx.canvas.width, height: ctx.canvas.height }),
      outer = CRAFT_UI.frame;
    const intro = Math.min(1, this.openAge / 0.22),
      fade =
        this.balance.state === 'sync'
          ? Math.min(1, (ANUBIS.syncTime - this.balance.syncAge) / 0.55)
          : 1;
    ctx.save();
    ctx.globalAlpha *= intro * fade;
    ctx.fillStyle = '#061016e8';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.translate(f.x, f.y);
    ctx.scale(f.scale, f.scale);
    drawAnubisPanel(ctx, this, stage, outer);
    ctx.restore();
  }
}
