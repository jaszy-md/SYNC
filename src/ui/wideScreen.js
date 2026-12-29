// Screens wider than 16:9, such as 21:9 and 32:9. The page keeps its shape in the middle and grows
// with the height of the screen. The visible part of a stage never gets larger.
export const WIDE_RATIO = 2.25;
// The tallest panel and the game with its controls both fit in this height.
const DESIGN_HEIGHT = 884;
let zoom = 1;

export const isWide = (width, height) => width / height >= WIDE_RATIO;
export const wideZoom = (width, height) =>
  isWide(width, height) ? Math.max(1, height / DESIGN_HEIGHT) : 1;
// Page pixels per CSS pixel inside #app. Divide measured page positions by this.
export const pageZoom = () => zoom;

export function followScreen(app, view = globalThis) {
  const update = () => {
    const { innerWidth: width, innerHeight: height } = view;
    zoom = wideZoom(width, height);
    app.classList.toggle('wide-screen', isWide(width, height));
    app.style.setProperty('--page-zoom', String(zoom));
  };
  view.addEventListener('resize', update);
  update();
}
