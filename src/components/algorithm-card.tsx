import Image from "next/image";
import Link from "next/link";
import { focusRing } from "@/components/ui/link-styles";
import {
  PREVIEW_FOCUS,
  PREVIEW_SIZE,
  previewAlt,
  type AlgorithmInfo,
} from "@/lib/algorithms";

export function AlgorithmCard({
  algorithm,
  preloadPreview = false,
}: {
  algorithm: AlgorithmInfo;
  preloadPreview?: boolean;
}) {
  const id = `algorithm-${algorithm.slug}`;
  const titleId = `${id}-title`;

  return (
    <article
      id={id}
      aria-labelledby={titleId}
      // The title link is stretched over the whole card.
      className="group relative flex h-full scroll-mt-24 flex-col gap-4"
    >
      {/* On phones, the middle at actual size, so the dots show; wider, the
          whole specimen scaled down smoothly (nearest-neighbor would add
          moiré). Outlined when a link points at the card. */}
      <div className="bg-well group-target:outline-fg aspect-square overflow-hidden outline-offset-4 group-target:outline-2">
        <Image
          src={algorithm.preview}
          alt={previewAlt(algorithm)}
          width={PREVIEW_SIZE}
          height={PREVIEW_SIZE}
          unoptimized
          preload={preloadPreview}
          className="pixelated sm:image-smooth size-full object-none sm:object-cover"
          style={{
            objectPosition: `${PREVIEW_FOCUS.x * 100}% ${PREVIEW_FOCUS.y * 100}%`,
          }}
        />
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
          <h3 id={titleId} className="text-cta font-semibold">
            <Link
              href={`/algorithms/${algorithm.slug}`}
              className={`group-hover:text-fg-strong transition-colors after:absolute after:inset-0 ${focusRing}`}
            >
              {algorithm.shortName}
            </Link>
          </h3>
          <p className="text-readout text-fg-muted">{algorithm.year ?? "—"}</p>
        </div>
        <p className="text-readout text-fg-subtle max-sm:hidden">
          {algorithm.author ?? "Unknown"}
        </p>
      </div>
      <p className="text-fg-muted text-sm leading-relaxed max-sm:hidden">
        {algorithm.description}
      </p>
    </article>
  );
}
