import { CrispPicture } from "@/components/crisp-picture";
import { LocaleLink } from "@/components/locale-link";
import { focusRing } from "@/components/ui/link-styles";
import type { Locale } from "@/i18n/locale";
import { panelTexts, recipeTexts, shellTexts } from "@/i18n/pages";
import { PALETTE_FIGURES, type PresetId } from "@/lib/figures";
import { paletteHref } from "@/lib/palette-guides";
import { PALETTE_PRESETS, paletteStripes } from "@/lib/palettes";
import { cn } from "@/lib/utils";
import { workShows } from "@/lib/work-guides";

/** What a palette's picture shows, and in what colors. */
export function paletteAlt(id: PresetId, locale: Locale) {
  const { palettes } = panelTexts(locale);
  const shows = workShows(PALETTE_FIGURES[id].work, locale);
  return `${shows}, ${recipeTexts(locale).caption.palette(palettes[id])}`;
}

/** A palette with a picture in it, its colors under it and its name. */
export function PaletteCell({
  locale,
  id,
  name,
  note,
  href,
  picture,
  colors,
  heading: Heading,
  large = false,
  children,
}: {
  locale: Locale;
  /** Its anchor, where it is a public one. */
  id?: string;
  name: string;
  /** Beside the name: how many colors. */
  note: string;
  href: string;
  picture: { src: string; width: number; height: number; alt: string };
  colors: readonly string[];
  heading: "h2" | "h3";
  /** With a taller band of colors and room for a text. */
  large?: boolean;
  children?: string;
}) {
  return (
    <li
      id={id}
      className={cn(
        "group relative min-w-0",
        large && "scroll-mt-(--header-height)",
      )}
    >
      <CrispPicture {...picture} fine className="aspect-4/3" />
      <div
        aria-hidden="true"
        className={large ? "h-6 lg:h-10" : "h-3 md:h-4"}
        style={{ background: paletteStripes(colors) }}
      />
      <div
        className={
          large
            ? "px-4 pt-3.5 pb-9 lg:pb-12"
            : "px-3 pt-2.5 pb-5 md:px-4 md:pb-6"
        }
      >
        <Heading
          className={cn(
            "flex justify-between gap-3",
            large ? "font-medium" : "text-label",
          )}
        >
          <LocaleLink
            locale={locale}
            href={href}
            note="none"
            className={cn(
              "truncate group-hover:underline group-hover:underline-offset-4 after:absolute after:inset-0",
              large && "max-sm:whitespace-normal",
              focusRing,
            )}
          >
            {name}
          </LocaleLink>
          <span className="text-fg-muted shrink-0 font-normal max-sm:hidden">
            {note}
          </span>
        </Heading>
        {children && (
          <p className="text-fg-muted mt-1 text-sm leading-relaxed">
            {children}
          </p>
        )}
      </div>
    </li>
  );
}

/** Every palette, edge to edge. */
export function PaletteWall({ locale }: { locale: Locale }) {
  const { palettes } = panelTexts(locale);
  return (
    <ul className="grid grid-cols-2 md:grid-cols-4">
      {PALETTE_PRESETS.map(({ id, colors }) => (
        <PaletteCell
          key={id}
          locale={locale}
          name={palettes[id]}
          note={shellTexts(locale).colors(colors.length)}
          href={paletteHref(id)}
          picture={{ ...pictureOf(id), alt: paletteAlt(id, locale) }}
          colors={colors}
          heading="h3"
        />
      ))}
    </ul>
  );
}

/** What a picture needs of a palette's figure. */
export function pictureOf(id: PresetId) {
  const { src, width, height } = PALETTE_FIGURES[id];
  return { src, width, height };
}
