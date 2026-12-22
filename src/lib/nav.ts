/** The site's four places, in the order every page lists them. */
export const NAV_ITEMS = [
  { id: "editor", label: "Editor", href: "/editor" },
  { id: "algorithms", label: "Algorithms", href: "/algorithms" },
  { id: "palettes", label: "Palettes", href: "/palettes" },
  { id: "gallery", label: "Gallery", href: "/gallery" },
] as const;

export type NavId = (typeof NAV_ITEMS)[number]["id"];

/**
 * Whether a path is one of the four places, or a page of one. They share the
 * editor's state (the `(studio)` route group), so an open image stays open
 * between them; any other page drops it.
 */
export function inStudio(pathname: string) {
  return NAV_ITEMS.some(
    ({ href }) => pathname === href || pathname.startsWith(`${href}/`),
  );
}
