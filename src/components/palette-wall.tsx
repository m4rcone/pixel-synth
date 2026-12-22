import Link from "next/link";
import { CrispPicture } from "@/components/crisp-picture";
import { focusRing } from "@/components/ui/link-styles";
import { PALETTE_FIGURES, type PresetId } from "@/lib/figures";
import { paletteHref } from "@/lib/palette-guides";
import { PALETTE_PRESETS, paletteStripes } from "@/lib/palettes";
import { cn } from "@/lib/utils";
import { getWorkGuide } from "@/lib/work-guides";

/** What a palette's picture shows, and in what colors. */
export function paletteAlt(id: PresetId, name: string) {
  const { shows } = getWorkGuide(PALETTE_FIGURES[id].work);
  return `${shows}, in the ${name} palette`;
}

/** A palette with a picture in it, its colors under it and its name. */
export function PaletteCell({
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
          <Link
            href={href}
            className={cn(
              "truncate group-hover:underline group-hover:underline-offset-4 after:absolute after:inset-0",
              focusRing,
            )}
          >
            {name}
          </Link>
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
export function PaletteWall({ heading = "h3" }: { heading?: "h2" | "h3" }) {
  return (
    <ul className="grid grid-cols-2 md:grid-cols-4">
      {PALETTE_PRESETS.map(({ id, name, colors }) => (
        <PaletteCell
          key={id}
          name={name}
          note={`${colors.length} colors`}
          href={paletteHref(id)}
          picture={{ ...pictureOf(id), alt: paletteAlt(id, name) }}
          colors={colors}
          heading={heading}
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
