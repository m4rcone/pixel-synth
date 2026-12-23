import { localeOf, type Locale } from "@/i18n/locale";
import { englishPath } from "@/i18n/paths";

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
const PLACES = ["effects", "algorithms", "palettes", "gallery"] as const;

/**
 * The top bar's words. Both languages are in every page's script, unlike the
 * rest of the texts: the server draws the bar on most pages and the browser
 * on the editor's, and they are few.
 */
export const BAR: Record<
  Locale,
  {
    home: string;
    menu: string;
    places: string;
    openEditor: string;
    labels: Record<(typeof PLACES)[number], string>;
  }
> = {
  en: {
    home: "PixelSynth home",
    menu: "Menu",
    places: "Primary",
    openEditor: "Open editor",
    labels: {
      effects: "Effects",
      algorithms: "Algorithms",
      palettes: "Palettes",
      gallery: "Gallery",
    },
  },
  "pt-br": {
    home: "PixelSynth, página inicial",
    menu: "Menu",
    places: "Principal",
    openEditor: "Abrir o editor",
    labels: {
      effects: "Efeitos",
      algorithms: "Algoritmos",
      palettes: "Paletas",
      gallery: "Galeria",
    },
  },
};

/**
 * What the editor's bar shows beside its tools as it gets wider: the site's
 * places (narrower, the image's menu has them, and the link to the other
 * language, which goes to the help), then the file pill at its center with
 * the image's sizes. Portuguese needs more room for each: its words are
 * longer, and three of its links say that they lead to English.
 */
export const BAR_ROOM: Record<
  Locale,
  { places: string; menuPlaces: string; center: string; sizes: string }
> = {
  en: {
    places: "max-lg:hidden",
    menuPlaces: "lg:hidden",
    center: "xl:absolute xl:left-1/2 xl:mx-0 xl:max-w-76 xl:-translate-x-1/2",
    sizes: "max-xl:hidden",
  },
  "pt-br": {
    places: "max-xl:hidden",
    menuPlaces: "xl:hidden",
    center:
      "wide:absolute wide:left-1/2 wide:mx-0 wide:max-w-76 wide:-translate-x-1/2",
    sizes: "max-wide:hidden",
  },
};

export type NavItem = {
  id: NavId;
  label: string;
  /** Its English address: LocaleLink finds the visitor's. */
  href: string;
};

/** The menu in a language. */
export const navItems = (locale: Locale): NavItem[] =>
  PLACES.map((id) => ({
    id,
    label: BAR[locale].labels[id],
    href: `/${id}`,
  }));

/** The editor and the menu's places: the `(studio)` route groups. */
const STUDIO = ["/editor", ...PLACES.map((id) => `/${id}`)];

/**
 * Whether a path is one of the studio's places, or a page of one. They share
 * the editor's state, so an open image stays open between them; any other
 * page drops it.
 */
export function inStudio(pathname: string) {
  const english = englishPath(pathname);
  return STUDIO.some(
    (href) => english === href || english.startsWith(`${href}/`),
  );
}

/**
 * Whether going from a page to another keeps what is open in the editor:
 * both in the studio, and in one language. Each language is a document of
 * its own, so changing it loads the page again.
 */
export const keepsWork = (from: string, to: string) =>
  inStudio(from) && inStudio(to) && localeOf(from) === localeOf(to);
