import { benchFrame } from '../../shared/crafting/craftingConfig.js';
import { polygon } from './egyptAssets.js';
import { gateSounds } from '../../shared/gate/gateAudio.js';
export class EgyptPuzzlePanel {
  constructor(mode, onSolved) {
    this.kind = 'egypt';
    this.mode = mode;
    this.onSolved = onSolved;
    this.owner = 1;
    this.visible = true;
    this.solved = false;
    this.readerIndex = 0;
    this.decoded = [false, false, false];
    this.held = null;
    this.cursor = { x: 170, y: 180 };
    this.error = 0;
    this.age = 0;
    this.lastReaderMove = 0;
    this.parts = [0, 1, 2].map((kind) => ({
      kind,
      x: 160 + kind * 95,
      y: 365,
      angle: 0,
      placed: false,
    }));
    this.slots = [
      { x: 565, y: 160, kind: 2, angle: 1 },
      { x: 760, y: 260, kind: 0, angle: 3 },
      { x: 530, y: 350, kind: 1, angle: 2 },
    ];
  }
  get busy() {
    return this.visible;
  }
  close() {
    this.cancelPointer();
    this.visible = false;
  }
  cancelPointer() {
    if (this.held !== null) {
      const p = this.parts[this.held];
      p.x = 160 + p.kind * 95;
      p.y = 365;
    }
    this.held = null;
  }
  pointerMove(p) {
    this.cursor = { ...p };
  }
  pointerDown(p) {
    this.pointerMove(p);
    this.pending = { ...p };
  }
  click() {
    if (this.held === null) {
      const p = this.parts.find(
        (p) => !p.placed && Math.hypot(p.x - this.cursor.x, p.y - this.cursor.y) < 43,
      );
      if (p) this.held = p.kind;
      return;
    }
    const p = this.parts[this.held],
      slot = this.slots.find((t) => Math.hypot(t.x - this.cursor.x, t.y - this.cursor.y) < 48);
    if (
      slot &&
      slot.kind === p.kind &&
      slot.angle === p.angle &&
      this.decoded[p.kind] &&
      this.readerIndex === p.kind
    ) {
      p.placed = true;
      p.x = slot.x;
      p.y = slot.y;
      this.held = null;
      gateSounds.stone(0.2);
    } else {
      this.error = 1;
      this.stage.solar.wrongUntil = this.stage.time + 3;
      this.cancelPointer();
      gateSounds.stone(0.15);
    }
    if (this.parts.every((p) => p.placed)) {
      this.solved = true;
      this.visible = false;
      this.onSolved();
      gateSounds.treasure();
    }
  }
  update(dt, s, a) {
    this.stage = s;
    this.age += dt;
    this.error = Math.max(0, this.error - dt);
    const readerMove = Math.sign(a[0].move ?? 0);
    if (readerMove && readerMove !== this.lastReaderMove)
      this.readerIndex = (this.readerIndex + readerMove + 3) % 3;
    this.lastReaderMove = readerMove;
    if (a[0].interact) {
      this.decoded[this.readerIndex] = true;
      gateSounds.magic();
    }
    const c = a[1].crafting ?? {};
    if (c.close) {
      this.close();
      return;
    }
    if (Math.abs(c.x ?? 0) + Math.abs(c.y ?? 0) > 0.1) {
      this.cursor.x = Math.max(80, Math.min(880, this.cursor.x + (c.x ?? 0) * dt * 300));
      this.cursor.y = Math.max(100, Math.min(430, this.cursor.y + (c.y ?? 0) * dt * 300));
    }
    if (c.cancel && this.held !== null)
      this.parts[this.held].angle = (this.parts[this.held].angle + 1) % 4;
    if (this.pending || c.primary) {
      this.pending = null;
      this.click();
    }
    if (this.held !== null) {
      this.parts[this.held].x = this.cursor.x;
      this.parts[this.held].y = this.cursor.y;
    }
  }
  draw(ctx, s) {
    const glyphs = this.mode === 'altar' ? ['scarab', 'ankh', 'eye'] : ['eye', 'sun', 'wave'];
    ctx.save();
    ctx.fillStyle = '#061016de';
    ctx.fillRect(0, 0, 1200, 660);
    const f = benchFrame({ width: 1200, height: 660 });
    ctx.translate(f.x, f.y);
    ctx.scale(f.scale, f.scale);
    ctx.fillStyle = this.error > 0 ? '#512d26' : '#302a20';
    ctx.strokeStyle = '#c2a15d';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(25, 25, 910, 450, 20);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(650, 255);
      ctx.rotate(
        (this.parts[i].angle * Math.PI) / 2 + (this.held === i ? Math.sin(this.age * 2) * 0.02 : 0),
      );
      ctx.strokeStyle = ['#a88a50', '#216772', '#d4b568'][i];
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, 0, 105 + i * 25, 0, Math.PI * 2);
      ctx.stroke();
      for (let j = 0; j < 8; j++)
        s.assets.glyph(
          ctx,
          Math.cos((j * Math.PI) / 4) * (105 + i * 25),
          Math.sin((j * Math.PI) / 4) * (105 + i * 25),
          glyphs[j % 3],
          '#bda76c',
          15,
        );
      ctx.restore();
    }
    ctx.fillStyle = '#f0d99c';
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      {
        mechanism: 'THE FORGOTTEN MECHANISM',
        altar: 'THE CURSE OF THE PHARAOH',
        diamonds: 'THE GATE BETWEEN WORLDS',
      }[this.mode],
      480,
      65,
    );
    ctx.font = '12px monospace';
    ctx.fillStyle = '#b8d6cf';
    ctx.fillText(
      'A: ←/→ kies aanwijzing · interactie ontcijfert | B: beweeg cursor · A/E/Enter oppakken/plaatsen · B/Q/Backspace draaien',
      480,
      452,
    );
    ctx.fillStyle = '#112930';
    ctx.fillRect(65, 100, 330, 170);
    ctx.strokeStyle = '#3b8c91';
    ctx.strokeRect(65, 100, 330, 170);
    for (let i = 0; i < 3; i++) {
      s.assets.glyph(
        ctx,
        130 + i * 95,
        135,
        glyphs[i],
        i === this.readerIndex ? '#fff0a6' : '#71836e',
        30,
      );
      if (this.decoded[i] && i === this.readerIndex) {
        const slot = this.slots.find((t) => t.kind === i);
        s.assets.glyph(ctx, 200, 200, glyphs[i], '#94eada', 40);
        ctx.fillStyle = '#ddc797';
        ctx.font = '15px monospace';
        ctx.fillText(
          'Positie ' + (this.slots.indexOf(slot) + 1) + ' · ' + slot.angle + ' kwartslagen',
          230,
          244,
        );
      }
    }
    for (const [i, t] of this.slots.entries()) {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(this.age * 0.03 + i);
      ctx.strokeStyle = '#8c774c';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(0, 0, 57, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = '#5badad';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(t.x, t.y, 40, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#bfa96f';
      ctx.font = '12px monospace';
      ctx.fillText(String(i + 1), t.x, t.y - 65);
    }
    for (const p of this.parts) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.angle * Math.PI) / 2 + (p.placed ? Math.sin(this.age) * 0.015 : 0));
      ctx.shadowColor = p.placed ? '#75ebd8' : '#e5c363';
      ctx.shadowBlur = p.placed ? 17 : this.held === p.kind ? 12 : 0;
      const shape = [];
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2,
          r = this.mode === 'mechanism' ? (i % 2 ? 34 : 42) : 32;
        shape.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      polygon(
        ctx,
        shape,
        this.mode === 'diamonds' ? ['#64d9ff', '#71e6a1', '#f2ca65'][p.kind] : '#b99a50',
        '#ecd591',
      );
      ctx.fillStyle = '#203c40';
      ctx.fillRect(-6, -25, 12, 17);
      s.assets.glyph(ctx, 0, 4, glyphs[p.kind], '#153b42', 27);
      ctx.restore();
    }
    if (this.solved) {
      ctx.fillStyle = '#8ce1bc';
      ctx.fillText('VERBONDEN', 700, 410);
    }
    ctx.strokeStyle = '#f3e7ad';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.cursor.x, this.cursor.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
