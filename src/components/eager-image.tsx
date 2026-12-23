"use client";

/**
 * An image of a page's first screen. The page's own HTML preloads it; as a
 * client component it stays out of the page's payload, which every link to
 * the page prefetches, images included.
 */
export function EagerImage({ alt, ...props }: React.ComponentProps<"img">) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} loading="eager" fetchPriority="high" {...props} />
  );
}
