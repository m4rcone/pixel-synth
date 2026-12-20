import Image from "next/image";
import Link from "next/link";
import { focusRing } from "@/components/ui/link-styles";
import { cn } from "@/lib/utils";
import { getWorkGuide } from "@/lib/work-guides";
import {
  getWorkCategory,
  isTransparent,
  workCard,
  type Work,
} from "@/lib/works";

/**
 * A work in the gallery's grid: its picture 1:1 on the mat (cropped where
 * the card is narrower), then title, kind, credit and recipe. The title
 * link covers the card.
 */
export function WorkCard({
  work,
  heading: Heading = "h2",
  preload = false,
}: {
  work: Work;
  /** h3 under a section's own heading. */
  heading?: "h2" | "h3";
  preload?: boolean;
}) {
  const card = workCard(work);
  const guide = getWorkGuide(work.slug)!;
  const titleId = `work-${work.slug}-title`;

  return (
    <article
      aria-labelledby={titleId}
      className="group relative flex flex-col gap-4"
    >
      <div
        className={cn(
          "flex aspect-5/4 items-center justify-center overflow-hidden",
          isTransparent(work) ? "bg-checker" : "bg-well",
        )}
      >
        <Image
          src={card.src}
          alt={`${work.title}, ${guide.by}, dithered: ${work.short}`}
          width={card.width}
          height={card.height}
          unoptimized
          preload={preload}
          className="pixelated max-w-none flex-none"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <Heading className="text-cta font-semibold">
            <Link
              href={`/gallery/${work.slug}`}
              className={cn(
                "group-hover:text-fg-strong transition-colors after:absolute after:inset-0",
                focusRing,
              )}
            >
              <span id={titleId}>{work.title}</span>
            </Link>
          </Heading>
          <p className="text-readout text-fg-muted shrink-0">
            {getWorkCategory(work.category).singular}
          </p>
        </div>
        <p className="text-fg-muted text-sm leading-5.5">{guide.by}</p>
        <p className="text-readout text-fg-subtle">{work.short}</p>
      </div>
    </article>
  );
}
