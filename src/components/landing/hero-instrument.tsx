"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { CompareSlider } from "@/components/compare-slider";
import { Button } from "@/components/ui/button";
import type { AlgorithmId } from "@/lib/algorithms";
import type { Pixels } from "@/lib/editor/pixels";
import {
  describeTuning,
  isNeutral,
  NEUTRAL_TUNING,
  TUNING_SLIDERS,
  tuningReadout,
  type Tuning,
} from "@/lib/instrument";

/** Real pixels between two ruler ticks. */
const TICK = 20;

type Size = { width: number; height: number };

/** Display facts about a hero algorithm; `code` as `variantCode()` gives it. */
export type HeroAlgorithmInfo = {
  id: AlgorithmId;
  name: string;
  code?: string;
};

/** Display facts about a hero palette; `param` is null for 1-bit. */
export type HeroPaletteInfo = {
  id: string;
  name: string;
  colors: number;
  param: string | null;
};

const pad = (value: number, length = 3) => String(value).padStart(length, "0");

/** Wraps an index into `0…length - 1`. */
const wrap = (index: number, length: number) =>
  ((index % length) + length) % length;

/** The editor's engine over the instrument's picture, once loaded. */
type Engine = {
  render: (
    algorithm: AlgorithmId,
    palette: string | null,
    tuning: Tuning,
  ) => Pixels;
  /** The same look as a settings link's code. */
  code: (
    algorithm: AlgorithmId,
    palette: string | null,
    tuning: Tuning,
  ) => string;
};

/** An image file's pixels, as the browser decodes them. */
async function readPixels(src: string): Promise<Pixels> {
  const response = await fetch(src);
  if (!response.ok) throw new Error(`${src} answered ${response.status}`);
  const bitmap = await createImageBitmap(await response.blob());
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("No 2D canvas");
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  const { data, width, height } = context.getImageData(
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return { data, width, height };
}

/**
 * Loads the engine and the picture it renders, `width` pixels wide. Only a
 * slider asks for it: the page itself never carries the engine.
 */
async function loadEngine(src: string, width: number): Promise<Engine> {
  const [{ renderTuned, tunedCode }, source] = await Promise.all([
    import("@/lib/instrument-engine"),
    readPixels(src),
  ]);
  const scale = width / source.width;
  return {
    render: (algorithm, palette, tuning) =>
      renderTuned(source, algorithm, palette, scale, tuning),
    code: tunedCode,
  };
}

/**
 * The landing's before/after instrument: a picture, pre-rendered for every
 * algorithm × palette pair, behind a keyboard-operable divider. Two
 * steppers walk through the algorithms and the palettes. Rulers tick every
 * 20 pixels of the processing resolution and the readout follows the
 * pointer in those pixels. The sliders under them adjust the picture before
 * it is dithered: from the first touch the editor's engine renders it here,
 * on the page, into a canvas over the pre-rendered one.
 */
export function HeroInstrument({
  algorithms,
  palettes,
  variantPattern,
  size,
  original,
  subject,
  editorHref,
}: {
  // Everything comes in as data so the client bundle doesn't carry the
  // algorithm and palette catalogs. The first of each list is shown first.
  algorithms: HeroAlgorithmInfo[];
  palettes: HeroPaletteInfo[];
  /** Image path with `{algorithm}` and `{palette}` placeholders. */
  variantPattern: string;
  /** Processing size of every variant; the instrument shows them 1:1. */
  size: Size;
  /** The picture before dithering. */
  original: { src: string; alt: string };
  /** Names the picture in the variants' alt text, like "The same painting". */
  subject: string;
  /** The editor link the look's settings are added to. */
  editorHref: string;
}) {
  const [algorithmIndex, setAlgorithmIndex] = useState(0);
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const [tuning, setTuning] = useState<Tuning>(NEUTRAL_TUNING);
  // What the canvas holds: its look as a settings code, and the time the
  // render took. Null while the pre-rendered picture shows.
  const [live, setLive] = useState<{ code: string; ms: number } | null>(null);
  const [engineState, setEngineState] = useState<"idle" | "loading" | "failed">(
    "idle",
  );
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Promise<Engine> | null>(null);
  const id = useId();
  const tuned = !isNeutral(tuning);

  const algorithm = algorithms[algorithmIndex];
  const palette = palettes[paletteIndex];
  // 1-bit is the default mode, not a palette: it isn't numbered or counted,
  // so the counter agrees with the palette count quoted across the site.
  const presets = palettes.filter((p) => p.param);
  const palettePosition = palette.param
    ? `${pad(presets.indexOf(palette) + 1, 2)}/${pad(presets.length, 2)}`
    : `--/${pad(presets.length, 2)}`;
  const variant = (a: number, p: number) =>
    variantPattern
      .replace("{algorithm}", algorithms[wrap(a, algorithms.length)].id)
      .replace("{palette}", palettes[wrap(p, palettes.length)].id);

  // Warm the cache with the neighbors, so a step swaps instantly.
  useEffect(() => {
    for (const [a, p] of [
      [algorithmIndex - 1, paletteIndex],
      [algorithmIndex + 1, paletteIndex],
      [algorithmIndex, paletteIndex - 1],
      [algorithmIndex, paletteIndex + 1],
    ]) {
      new window.Image().src = variant(a, p);
    }
    // `variant` only reads props that never change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [algorithmIndex, paletteIndex]);

  // The tuned look, rendered here: once per frame at most, since a drag
  // asks for many. The engine is on its way since the first touch (`tune`).
  useEffect(() => {
    if (!tuned || !engine.current) return;
    let stale = false;
    let frame = 0;
    engine.current.then(
      ({ render, code }) => {
        if (stale) return;
        frame = requestAnimationFrame(() => {
          const context = canvas.current?.getContext("2d");
          if (!context) return;
          const start = performance.now();
          const pixels = render(algorithm.id, palette.param, tuning);
          context.putImageData(
            new ImageData(pixels.data, pixels.width, pixels.height),
            0,
            0,
          );
          setLive({
            code: code(algorithm.id, palette.param, tuning),
            ms: Math.round(performance.now() - start),
          });
          setEngineState("idle");
        });
      },
      () => {
        // Offline, or the script didn't arrive: the next touch asks again.
        engine.current = null;
        if (!stale) setEngineState("failed");
      },
    );
    return () => {
      stale = true;
      cancelAnimationFrame(frame);
    };
  }, [tuned, tuning, algorithm.id, palette.param]);

  /**
   * Away from the editor's defaults, the engine renders the picture (the
   * first touch loads it); back at them, the pre-rendered one shows again.
   */
  const tune = (next: Tuning) => {
    setTuning(next);
    if (isNeutral(next)) {
      setLive(null);
      setEngineState("idle");
    } else if (!engine.current) {
      engine.current = loadEngine(original.src, size.width);
      setEngineState("loading");
    }
  };

  // A tuned look travels as a settings code; an untuned one by its names,
  // over the code of what they don't say.
  const editorLink =
    tuned && live
      ? `${editorHref}&s=${live.code}`
      : editorHref +
        (algorithm.code ? `&s=${algorithm.code}` : "") +
        `&algorithm=${algorithm.id}` +
        (palette.param ? `&palette=${palette.param}` : "");
  const adjustments = tuned ? describeTuning(tuning) : "";
  const notice =
    engineState === "failed"
      ? "The engine didn’t load. Check your connection, then move a slider again."
      : engineState === "loading"
        ? "Loading the editor’s engine…"
        : "";

  return (
    <figure className="flex w-full max-w-124 min-w-0 flex-col gap-4 xl:justify-self-end">
      <div className="relative pt-3.5 pl-4">
        <div
          aria-hidden="true"
          className="ruler-x absolute top-0 right-0 left-4 h-1.5"
          style={{ "--ticks": size.width / TICK } as CSSProperties}
        />
        <div
          aria-hidden="true"
          className="ruler-y absolute top-3.5 bottom-0 left-0 w-1.5"
          style={{ "--ticks": size.height / TICK } as CSSProperties}
        />
        <div className="ring-line-strong ring-offset-surface ring-1 ring-offset-4">
          <CompareSlider
            before={original}
            after={{
              src: variant(algorithmIndex, paletteIndex),
              alt: `${subject} dithered with ${algorithm.name} ${palette.param ? `and the ${palette.name} palette` : "in 1-bit black and white"}, ${size.width} × ${size.height} pixels${adjustments ? `, adjusted: ${adjustments}` : ""}`,
            }}
            width={size.width}
            height={size.height}
            beforeSizes="(max-width: 640px) 100vw, 480px"
            // Shown 1:1 from sm up; smaller screens scale it down smoothly
            // (nearest-neighbor would add moiré).
            afterClassName="max-sm:image-smooth"
            // The live render, over the picture it replaces: the image
            // under it keeps the description.
            afterOverlay={
              <canvas
                ref={canvas}
                aria-hidden="true"
                width={size.width}
                height={size.height}
                hidden={!(tuned && live)}
                className="pixelated max-sm:image-smooth absolute inset-0 size-full"
              />
            }
            onPointerPosition={setPoint}
          />
        </div>
        {/* Pointer readout, centered under the image: visual only, it tracks
            the mouse. The idle text has as many characters as a reading, so
            its (monospaced) width never changes. */}
        <p
          aria-hidden="true"
          className="text-readout text-fg mt-3 text-center whitespace-pre"
        >
          {point
            ? `X ${pad(Math.min(size.width - 1, Math.floor(point.x * size.width)))} · Y ${pad(Math.min(size.height - 1, Math.floor(point.y * size.height)))}`
            : "X --- · Y ---"}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Stepper
          label="Algorithm"
          noun="algorithm"
          value={algorithm.name}
          position={`${pad(algorithmIndex + 1, 2)}/${pad(algorithms.length, 2)}`}
          onStep={(step) =>
            setAlgorithmIndex((i) => wrap(i + step, algorithms.length))
          }
        />
        <Stepper
          label="Palette"
          noun="palette"
          value={palette.name}
          position={palettePosition}
          onStep={(step) =>
            setPaletteIndex((i) => wrap(i + step, palettes.length))
          }
        />
      </div>

      <div
        role="group"
        aria-label="Adjust"
        className="border-line grid gap-x-6 gap-y-3 border-t pt-4 sm:grid-cols-2"
      >
        {TUNING_SLIDERS.map((slider) => {
          const value = tuning[slider.key];
          const readout = tuningReadout(slider, value);
          return (
            <div key={slider.key} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3">
                <label
                  htmlFor={`${id}-${slider.key}`}
                  className="text-section text-fg-muted"
                >
                  {slider.label}
                </label>
                <span aria-hidden="true" className="text-readout text-fg">
                  {readout}
                </span>
              </div>
              {/* Native, so the landing doesn't load the slider's script. */}
              <input
                id={`${id}-${slider.key}`}
                type="range"
                min={slider.min}
                max={slider.max}
                step={0.01}
                value={value}
                aria-valuetext={readout}
                onChange={(event) =>
                  tune({ ...tuning, [slider.key]: Number(event.target.value) })
                }
                className="range-hairline w-full"
              />
            </div>
          );
        })}
        <div className="flex min-h-11 items-end justify-between gap-3">
          <label className="text-section text-fg-muted flex h-8 cursor-pointer items-center gap-2">
            <span className="relative grid size-4 place-items-center">
              <input
                type="checkbox"
                checked={tuning.invert}
                onChange={(event) =>
                  tune({ ...tuning, invert: event.target.checked })
                }
                className="peer border-input checked:bg-primary checked:border-primary hover:border-fg-muted focus-visible:outline-focus absolute inset-0 cursor-pointer appearance-none rounded-xs border bg-transparent transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2"
              />
              <Check
                aria-hidden="true"
                strokeWidth={2.5}
                className="text-on-primary pointer-events-none relative hidden size-3.5 peer-checked:block"
              />
            </span>
            Invert
          </label>
          {/* Always there, so it keeps the focus after it is used: with
              nothing to reset it only looks and says it is off. */}
          <Button
            variant="quiet"
            size="sm"
            aria-disabled={!tuned}
            onClick={() => tune(NEUTRAL_TUNING)}
            className="aria-disabled:pointer-events-none aria-disabled:opacity-40"
          >
            Reset
          </Button>
        </div>
        {/* Out of the grid's flow, always in the page, so a screen reader
            hears it change; the script that never came is also written
            out. */}
        <p role="status" className="sr-only">
          {notice}
        </p>
        {engineState === "failed" && (
          <p
            aria-hidden="true"
            className="text-hint text-fg-muted sm:col-span-2"
          >
            {notice}
          </p>
        )}
      </div>

      <figcaption className="text-readout text-fg-muted flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <Link
          href={editorLink}
          // A drag changes the link many times a second: nothing to fetch
          // ahead of a click.
          prefetch={tuned ? false : null}
          className="text-fg hover:text-fg-strong decoration-line-strong hover:decoration-fg-strong focus-visible:outline-focus self-start underline underline-offset-4 outline-none focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Open this look in the editor
        </Link>
        <span>
          {size.width} × {size.height} · {palette.colors} colors
          {/* Proof the picture was made here: how long its render took.
              Short, so the line never wraps as it comes and goes. */}
          {tuned && live ? (
            <span aria-hidden="true"> · live · {live.ms} ms</span>
          ) : (
            engineState === "loading" && (
              <span aria-hidden="true"> · loading…</span>
            )
          )}
        </span>
      </figcaption>
    </figure>
  );
}

const stepButton =
  "text-fg hover:text-fg-strong hover:border-fg border-line-strong focus-visible:outline-focus grid size-11 shrink-0 place-items-center border transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 [&_svg]:size-4";

/** `‹ value ›` with a position counter; steps wrap around the ends. */
function Stepper({
  label,
  noun,
  value,
  position,
  onStep,
}: {
  label: string;
  noun: string;
  value: string;
  /** Counter shown after the value, like `03/17`. */
  position: string;
  onStep: (step: -1 | 1) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3"
    >
      <span aria-hidden="true" className="text-section text-fg-muted sm:w-22">
        {label}
      </span>
      <div className="flex w-full min-w-0 items-center sm:flex-1">
        <button
          type="button"
          aria-label={`Previous ${noun}`}
          onClick={() => onStep(-1)}
          className={stepButton}
        >
          <ChevronLeft aria-hidden="true" />
        </button>
        <output
          aria-live="polite"
          className="border-line-strong bg-surface flex h-11 min-w-0 flex-1 items-center justify-between gap-3 border-y px-3"
        >
          <span className="truncate text-sm font-semibold">{value}</span>
          <span className="text-readout text-fg-muted shrink-0">
            {position}
          </span>
        </output>
        <button
          type="button"
          aria-label={`Next ${noun}`}
          onClick={() => onStep(1)}
          className={stepButton}
        >
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
