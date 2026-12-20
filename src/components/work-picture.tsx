import type { CSSProperties } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { workCard, workResult, type Work } from "@/lib/works";

/**
 * A work's picture centered in a box; give the box a size with `className`
 * (an aspect or a height) and a mat. Works the gallery's cards enlarge come
 * at the largest whole scale that fits, up to the card's, cropped by at
 * most a sixteenth for a scale up; the others 1:1 where they fit, scaled
 * down smoothly where they don't.
 */
export function WorkPicture({
  work,
  alt,
  className,
}: {
  work: Work;
  alt: string;
  className?: string;
}) {
  const card = workCard(work);
  const enlarged = card.enlarge > 1;
  const result = workResult(work);
  const image = enlarged
    ? { src: result.still, width: result.width, height: result.height }
    : card;

  return (
    <div
      className={cn(
        "@container-size flex items-center justify-center overflow-hidden",
        className,
      )}
    >
      <Image
        src={image.src}
        alt={alt}
        width={image.width}
        height={image.height}
        unoptimized
        className={cn("crisp-fit", enlarged && "pixelated")}
        style={
          {
            "--crisp-width": `${image.width}px`,
            "--crisp-ratio": image.width / image.height,
            "--crisp-max": `${card.width}px`,
            "--crisp-slack": enlarged ? 1.0625 : 1,
          } as CSSProperties
        }
      />
    </div>
  );
}
