/** The site's three places, in the order every page lists them. */
export const NAV_ITEMS = [
  { id: "editor", label: "Editor", href: "/editor" },
  { id: "algorithms", label: "Algorithms", href: "/algorithms" },
  { id: "palettes", label: "Palettes", href: "/palettes" },
] as const;

export type NavId = (typeof NAV_ITEMS)[number]["id"];
