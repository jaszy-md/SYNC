import test from 'node:test';
import assert from 'node:assert/strict';
import { followScreen, isWide, pageZoom, wideZoom } from '../src/ui/wideScreen.js';
import { coverPage } from '../src/ui/worldGate.js';
import { travelerLayout } from '../src/ui/menuTravelers.js';
import { drawFarPyramid } from '../src/stages/stage03/tomb/summitView.js';

test('gewone schermen blijven zoals ze waren, ook in een venster', () => {
  for (const [w, h] of [
    [1920, 1080],
    [1920, 950],
    [2560, 1440],
    [2560, 1310],
    [1366, 625],
    [1280, 800],
    [390, 844],
  ]) {
    assert.equal(isWide(w, h), false, `${w}x${h}`);
    assert.equal(wideZoom(w, h), 1);
    assert.equal(coverPage(w, h).scale, Math.max(w / 1200, h / 660));
  }
});
test('een breed scherm vergroot alles met de hoogte en nooit voorbij de rand', () => {
  for (const [w, h] of [
    [5120, 1440],
    [5120, 1310],
    [3840, 1080],
    [3440, 1440],
    [2560, 1080],
    [2560, 700],
  ]) {
    assert.equal(isWide(w, h), true, `${w}x${h}`);
    const zoom = wideZoom(w, h);
    assert.ok(zoom >= 1);
    // The game is 1200 x 660 with 58 for the controls; the page around it takes another 124.
    if (zoom > 1) assert.ok((660 + 58 + 124) * zoom <= h);
    assert.ok(1256 * zoom <= w);
    const { scale, x, y } = coverPage(w, h);
    assert.equal(scale, h / 660);
    assert.equal(y, 0);
    assert.ok(x > 0);
  }
});
test('de pagina volgt het scherm, ook als het venster verandert', () => {
  const classes = new Set(),
    style = {};
  let resize;
  const app = {
    classList: { toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) },
    style: { setProperty: (name, value) => (style[name] = value) },
  };
  const view = {
    innerWidth: 3840,
    innerHeight: 1080,
    addEventListener: (_, run) => (resize = run),
  };
  followScreen(app, view);
  assert.ok(classes.has('wide-screen'));
  assert.equal(style['--page-zoom'], String(pageZoom()));
  assert.ok(pageZoom() > 1);
  view.innerWidth = 1920;
  resize();
  assert.equal(classes.has('wide-screen'), false);
  assert.equal(pageZoom(), 1);
});
test('de verre piramide vult op een breed scherm ook beide zijkanten', () => {
  for (const [w, h] of [
    [5120, 1440],
    [2560, 1080],
    [1920, 1080],
  ]) {
    const c = coverPage(w, h),
      filled = [];
    const ctx = new Proxy(
      { fillRect: (...area) => filled.push(area) },
      {
        get: (target, key) =>
          target[key] ??
          (String(key).endsWith('Gradient') ? () => ({ addColorStop() {} }) : () => {}),
        set: () => true,
      },
    );
    drawFarPyramid(ctx, 1, 1, Math.max(0, c.x / c.scale));
    const [x, y, width, height] = filled[0];
    assert.ok(c.x + x * c.scale <= 0.01 && c.x + (x + width) * c.scale >= w - 0.01);
    assert.ok(c.y + y * c.scale <= 0.01 && c.y + (y + height) * c.scale >= h - 0.01);
  }
});
test('de reizigers op de homepage blijven op een breed scherm bij elkaar', () => {
  const wide = travelerLayout(3142, 884, 500, 1700),
    normal = travelerLayout(1920, 1080, 500, 900);
  assert.ok(wide.spacing <= 780 / 5);
  assert.ok(wide.left > 1700);
  assert.equal(normal.left, 1920 * 0.55);
});
