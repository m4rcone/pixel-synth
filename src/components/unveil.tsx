"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { crispFill, type Focus } from "@/components/crisp-picture";
import { pictureUrl } from "@/lib/picture-url";
import { cn } from "@/lib/utils";

/**
 * A picture that dissolves back into the one it was made from, while the
 * pointer is over its tile or the tile's link has the keyboard's focus. The
 * original loads with the first look at it; where nothing hovers, the tile
 * is only a link.
 */
export function Unveil({
  original,
  size,
  focus,
  fine,
  whole = false,
  children,
}: {
  /** The file the picture was made from. */
  original: string;
  /** The size of the dithered picture: both show at the same one. */
  size: { width: number; height: number };
  focus?: Focus;
  fine?: boolean;
  /** The picture isn't cropped: it is all the box holds. */
  whole?: boolean;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [wanted, setWanted] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // The tile's link lies over the picture, so the tile is what is watched.
  useEffect(() => {
    const tile = box.current?.closest("li");
    if (!tile) return;
    const watching = new AbortController();
    const { signal } = watching;
    const show = (event: Event) => {
      const mouse = (event as PointerEvent).pointerType === "mouse";
      const keys =
        event.type === "focusin" &&
        (event.target as HTMLElement).matches(":focus-visible");
      if (mouse || keys) setWanted(true);
    };
    const hide = () => setWanted(false);
    tile.addEventListener("pointerenter", show, { signal });
    tile.addEventListener("focusin", show, { signal });
    tile.addEventListener("pointerleave", hide, { signal });
    tile.addEventListener("focusout", hide, { signal });
    return () => watching.abort();
  }, []);

  return (
    <div ref={box} className="relative">
      {children}
      {wanted && (
        <span
          aria-hidden="true"
          className="@container-size absolute inset-0 overflow-hidden"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={pictureUrl(original)}
            alt=""
            onLoad={() => setLoaded(true)}
            className={
              loaded
                ? cn(
                    "image-smooth stage-in",
                    whole ? "size-full object-cover" : "crisp-fill",
                    fine && "crisp-fine",
                  )
                : "sr-only"
            }
            style={crispFill(size, focus)}
          />
        </span>
      )}
    </div>
  );
}
