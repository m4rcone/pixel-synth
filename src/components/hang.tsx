import type { CSSProperties } from "react";
import { CrispPicture } from "@/components/crisp-picture";
import { LocaleLink } from "@/components/locale-link";
import { Loop } from "@/components/loop";
import { Unveil } from "@/components/unveil";
import { focusRing } from "@/components/ui/link-styles";
import type { Locale } from "@/i18n/locale";
import { hungPicture } from "@/lib/gallery-wall";
import { cn } from "@/lib/utils";
import { workAlt, workCaption, workTitle } from "@/lib/work-guides";
import {
  isAnimated,
  isTransparent,
  workOriginal,
  type Work,
} from "@/lib/works";

/** How wide a work hangs, in pixels, as a variable. */
export const hungWidth = (work: Work) =>
  ({ "--hung-width": hungPicture(work).width }) as CSSProperties;

/**
 * How a work's pixels are drawn: smoothly where it hangs smaller than it is,
 * which a wall as wide as its rows were composed for, and a strip off the
 * phone, never do.
 */
const RENDERING = {
  wall: "image-smooth @wall/wall:pixelated",
  strip: "image-smooth lg:pixelated",
} as const;

/**
 * A work hung whole, as wide as its list item, with its name and what made
 * it under it. Its link covers the item, which must be a positioned group;
 * with the pointer over it the original comes back.
 */
export function HungWork({
  locale,
  work,
  on,
  heading: Heading = "h3",
  eager = false,
}: {
  locale: Locale;
  work: Work;
  on: keyof typeof RENDERING;
  heading?: "h2" | "h3";
  /** For the ones in the first screen. */
  eager?: boolean;
}) {
  const { src, still, width, height } = hungPicture(work);
  const picture = {
    width,
    height,
    alt: workAlt(work, locale),
    whole: 1,
    rendering: RENDERING[on],
  };
  const mat = isTransparent(work) ? "bg-checker" : undefined;

  return (
    <>
      <div className="self-end">
        {isAnimated(work) ? (
          <Loop src={src} still={still} {...picture} className={mat} />
        ) : (
          <Unveil
            original={workOriginal(work).src}
            size={{ width, height }}
            whole
          >
            <CrispPicture
              src={src}
              {...picture}
              eager={eager}
              className={mat}
            />
          </Unveil>
        )}
      </div>
      <div className="mt-3.5 self-start">
        <Heading className="text-cta font-medium">
          <LocaleLink
            locale={locale}
            href={`/gallery/${work.slug}`}
            className={cn(
              "group-hover:underline group-hover:underline-offset-4 after:absolute after:inset-0",
              focusRing,
            )}
          >
            {workTitle(work, locale)}
          </LocaleLink>
        </Heading>
        <p className="text-fg-muted mt-1 text-sm leading-relaxed">
          {workCaption(work, locale)}
        </p>
      </div>
    </>
  );
}

/** A work in a strip, at its own size or as wide as most of a phone. */
export function StripWork({ locale, work }: { locale: Locale; work: Work }) {
  return (
    <li
      className="group w-strip relative row-span-2 grid snap-start grid-rows-subgrid"
      style={hungWidth(work)}
    >
      <HungWork locale={locale} work={work} on="strip" />
    </li>
  );
}
