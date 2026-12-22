/**
 * How tall the editor's canvas is under lg, in rem: `h-75`, and `md:h-125`
 * from md (canvas.tsx).
 */
const HEIGHT = { phone: 18.75, tablet: 31.25 };

/** Whether the window is at least so many rem wide, as the breakpoints are. */
const from = (rem: number) =>
  window.matchMedia(`(min-width: ${rem}rem)`).matches;

/**
 * The room the editor's canvas has under lg, where it is as wide as the page
 * and as tall as the design says, in the screen's own pixels. Null from lg,
 * where it follows the window.
 */
export function smallCanvas(): { width: number; height: number } | null {
  if (from(64)) return null;
  const page = document.documentElement;
  const rem = parseFloat(getComputedStyle(page).fontSize);
  const dpr = window.devicePixelRatio || 1;
  return {
    width: page.clientWidth * dpr,
    height: (from(48) ? HEIGHT.tablet : HEIGHT.phone) * rem * dpr,
  };
}
