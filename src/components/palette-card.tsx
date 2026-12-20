import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { focusRing } from "@/components/ui/link-styles";
import { paletteStripes } from "@/lib/palettes";
import { PALETTE_PREVIEW_FOCUS, PALETTE_PREVIEW_SIZE } from "@/lib/samples";

/**
 * A palette on the palettes page: the sample dithered to it, its colors as a strip,
 * then name, size and matching. The title link covers the card.
 */
export function PaletteCard({
  id,
  name,
  href,
  opensEditor = false,
  meta,
  description,
  colors,
  preview,
  preload = false,
  children,
}: {
  /** The card is `#palette-<id>`. */
  id: string;
  name: string;
  /** Its page, or the editor with it selected. */
  href: string;
  opensEditor?: boolean;
  /** "16 · by color". */
  meta: string;
  description: string;
  colors?: readonly string[];
  preview?: { src: string; alt: string };
  preload?: boolean;
  /** Fills the frame when there is no preview. */
  children?: ReactNode;
}) {
  const nameId = `palette-${id}-name`;

  return (
    <article
      id={`palette-${id}`}
      aria-labelledby={nameId}
      className="group relative flex h-full scroll-mt-24 flex-col gap-4"
    >
      {/* The preview's middle at actual size, so every dot keeps the
          palette's own colors. Outlined when a link points at the card. */}
      <div className="group-target:outline-fg outline-offset-4 group-target:outline-2">
        <div className="bg-well relative aspect-3/2 overflow-hidden">
          {preview ? (
            <Image
              src={preview.src}
              alt={preview.alt}
              width={PALETTE_PREVIEW_SIZE.width}
              height={PALETTE_PREVIEW_SIZE.height}
              unoptimized
              preload={preload}
              className="pixelated size-full object-none"
              style={{
                objectPosition: `${PALETTE_PREVIEW_FOCUS.x * 100}% ${PALETTE_PREVIEW_FOCUS.y * 100}%`,
              }}
            />
          ) : (
            children
          )}
        </div>
        {/* Without colors, the same height, so titles line up in a row. */}
        <div
          aria-hidden="true"
          className="h-3"
          style={
            colors ? { backgroundImage: paletteStripes(colors) } : undefined
          }
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
          <h3 className="text-cta font-semibold">
            <Link
              href={href}
              className={`group-hover:text-fg-strong transition-colors after:absolute after:inset-0 ${focusRing}`}
            >
              <span id={nameId}>{name}</span>
              {opensEditor && (
                <span className="sr-only"> (opens the editor)</span>
              )}
            </Link>
          </h3>
          <p className="text-readout text-fg-muted">{meta}</p>
        </div>
        <p className="text-fg-muted text-sm leading-relaxed max-sm:hidden">
          {description}
        </p>
      </div>
    </article>
  );
}
