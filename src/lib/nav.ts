/** A place of the site: a page of its own, or a library of them. */
export type NavId =
  | "editor"
  | "effects"
  | "algorithms"
  | "palettes"
  | "gallery";

/**
 * What the menu lists, in the order every page shows it. The editor isn't in
 * it: a button beside the menu opens it from everywhere else.
 */
export const NAV_ITEMS: readonly { id: NavId; label: string; href: string }[] =
  [
    { id: "effects", label: "Effects", href: "/effects" },
    { id: "algorithms", label: "Algorithms", href: "/algorithms" },
    { id: "palettes", label: "Palettes", href: "/palettes" },
    { id: "gallery", label: "Gallery", href: "/gallery" },
  ];

/** The editor and the menu's places: the `(studio)` route group. */
const STUDIO = ["/editor", ...NAV_ITEMS.map(({ href }) => href)];

/**
 * Whether a path is one of the studio's places, or a page of one. They share
 * the editor's state, so an open image stays open between them; any other
 * page drops it.
 */
export function inStudio(pathname: string) {
  return STUDIO.some(
    (href) => pathname === href || pathname.startsWith(`${href}/`),
  );
}
