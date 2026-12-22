/** The editor's layout in rem, as its classes and `h-canvas` lay it out. */
const LAYOUT = {
  bar: 3.5,
  /** Beside the canvas from lg. */
  panel: 22.5,
  toolbar: 4.75,
  /** The canvas under lg, on a window tall enough for it. */
  phone: 15.25,
  tablet: 31.25,
  shortest: 8,
};

/** Whether the window is at least so many rem wide, as the breakpoints are. */
const from = (rem: number) =>
  window.matchMedia(`(min-width: ${rem}rem)`).matches;

/**
 * The size the editor's canvas has in this window, and the screen's density:
 * known before there is a canvas, for an image to open at a size that fills
 * it.
 */
export function canvasSize() {
  const page = document.documentElement;
  const rem = parseFloat(getComputedStyle(page).fontSize);
  const wide = from(64);
  const width = page.clientWidth - (wide ? LAYOUT.panel * rem : 0);
  const room = page.clientHeight - (LAYOUT.bar + LAYOUT.toolbar) * rem;
  const tallest = wide ? Infinity : from(48) ? LAYOUT.tablet : LAYOUT.phone;
  return {
    width,
    height: Math.max(LAYOUT.shortest * rem, Math.min(room, tallest * rem)),
    density: window.devicePixelRatio || 1,
  };
}
