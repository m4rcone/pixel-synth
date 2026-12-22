"use client";

import { useEffect, useState } from "react";
import { Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export type Tile = {
  hex: string;
  rgb: string;
  name?: string;
  /** Beside the name: "shade 3". */
  note?: string;
  /** Whether black reads better on it than white. */
  light: boolean;
};

/** How many share a row, by how many there are: every row is full. */
const LAYOUTS = {
  few: {
    list: "md:auto-cols-fr md:grid-flow-col",
    tile: "min-h-16 md:min-h-56",
  },
  fifteen: { list: "grid-cols-3 md:grid-cols-5", tile: "min-h-24 md:min-h-32" },
  sixteen: { list: "grid-cols-2 md:grid-cols-8", tile: "min-h-20 md:min-h-40" },
  many: {
    list: "grid-cols-6 md:grid-cols-9 xl:grid-cols-18",
    tile: "min-h-14",
  },
};

const layout = (count: number) =>
  LAYOUTS[
    count > 16
      ? "many"
      : count === 16
        ? "sixteen"
        : count === 15
          ? "fifteen"
          : "few"
  ];

/**
 * A palette's colors edge to edge. Each is a button that copies its hex
 * code; its text is black or white, whichever contrasts more: always at
 * least 4.5:1.
 */
export function ColorTiles({ name, tiles }: { name: string; tiles: Tile[] }) {
  const [copied, setCopied] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const { list, tile } = layout(tiles.length);
  const many = tiles.length > 16;
  const few = tiles.length < 15;

  useEffect(() => {
    if (copied === null) return;
    const timer = setTimeout(() => setCopied(null), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy(index: number) {
    const { hex } = tiles[index];
    try {
      await navigator.clipboard.writeText(hex);
      setCopied(index);
      setMessage(`${hex} copied`);
    } catch {
      setMessage("The browser blocked the clipboard.");
    }
  }

  return (
    <>
      <ul
        aria-label={`${name} colors`}
        className={cn("border-line grid border-y", list)}
      >
        {tiles.map(({ hex, rgb, name, note, light }, index) => (
          // The strong ink is black inside `inverse`, white outside.
          <li key={index} className={cn("grid", light && "inverse")}>
            <button
              type="button"
              onClick={() => copy(index)}
              style={{ backgroundColor: hex }}
              className={cn(
                "group text-fg-strong focus-visible:outline-fg-strong relative flex cursor-pointer text-left outline-none focus-visible:outline-2 focus-visible:-outline-offset-4",
                tile,
                many
                  ? "xs:p-1.5 items-end p-1 lg:p-2"
                  : few
                    ? "max-md:items-center max-md:justify-between max-md:px-4 md:flex-col md:justify-between md:p-4"
                    : "flex-col justify-between p-3 md:p-4",
              )}
            >
              {name && (
                <span className={cn("flex flex-col", many && "sr-only")}>
                  <span className="text-label">{name}</span>
                  {note && <span className="text-hint">{note}</span>}
                </span>
              )}
              <span
                className={cn(
                  "text-readout flex flex-col",
                  few && "max-md:items-end",
                )}
              >
                <span className="sr-only">Copy </span>
                {copied === index ? (
                  "Copied"
                ) : (
                  <span>
                    {/* Six to a row, a small phone has no room for it. */}
                    <span className={cn(many && "max-xs:hidden")}>#</span>
                    {hex.slice(1)}
                  </span>
                )}
                {!many && (
                  <span className={cn(!few && "max-lg:hidden")}>
                    <span className="sr-only">RGB </span>
                    {rgb}
                  </span>
                )}
              </span>
              {!many && (
                <Copy
                  aria-hidden="true"
                  className="absolute top-4 right-4 size-4 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 max-md:hidden"
                />
              )}
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className="sr-only">
        {message}
      </p>
    </>
  );
}
