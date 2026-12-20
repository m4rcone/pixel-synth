"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";

const COLUMNS = 36;
const ROWS = 24;
const PIXELS = COLUMNS * ROWS;
/** Pixels scanned per second while playing; the result then holds this
 * long (counted in scan steps past the last pixel) before it starts over. */
const SPEED = 100;
const END = PIXELS + 1.6 * SPEED;
/** Drawn size of a cell and the gap between cells, in canvas pixels. */
const CELL = 15;
const GAP = 2;

type Kernel = {
  id: string;
  name: string;
  short?: string;
  divisor: number;
  /** [dx, dy, weight]: the share of the error each neighbor gets. */
  taps: [number, number, number][];
  note: string;
};

const KERNELS: Kernel[] = [
  {
    id: "floyd-steinberg",
    name: "Floyd–Steinberg",
    divisor: 16,
    taps: [
      [1, 0, 7],
      [-1, 1, 3],
      [0, 1, 5],
      [1, 1, 1],
    ],
    note: "The error’s share for each neighbor: all of it is passed on.",
  },
  {
    id: "atkinson",
    name: "Atkinson",
    divisor: 8,
    taps: [
      [1, 0, 1],
      [2, 0, 1],
      [-1, 1, 1],
      [0, 1, 1],
      [1, 1, 1],
      [0, 2, 1],
    ],
    note: "Six eighths of the error go on, the rest is dropped: lighter, crisper tones.",
  },
  {
    id: "jarvis-judice-ninke",
    name: "Jarvis–Judice–Ninke",
    short: "JJN",
    divisor: 48,
    taps: [
      [1, 0, 7],
      [2, 0, 5],
      [-2, 1, 3],
      [-1, 1, 5],
      [0, 1, 7],
      [1, 1, 5],
      [2, 1, 3],
      [-2, 2, 1],
      [-1, 2, 3],
      [0, 2, 5],
      [1, 2, 3],
      [2, 2, 1],
    ],
    note: "Twelve neighbors over two rows share the error: smoother, slower.",
  },
  {
    id: "none",
    name: "None",
    divisor: 1,
    taps: [],
    note: "Nothing is passed on: each pixel is rounded alone, and the shading breaks into flat shapes.",
  },
];

/**
 * The picture, drawn for the grid: a sphere lit from the upper left, its
 * shadow on the floor and a dim wall behind. Tones run from 0 (black) to 1
 * (white); x and y are in units of the grid's height, from its center.
 */
function sphere(x: number, y: number) {
  const radius = 0.33;
  const dx = (x + 0.06) / radius;
  const dy = (y + 0.05) / radius;
  const d2 = dx * dx + dy * dy;
  if (d2 <= 1) {
    // Diffuse shading: the surface's slant toward the light.
    const light = [-0.5, -0.62, 0.6];
    const facing =
      (dx * light[0] + dy * light[1] + Math.sqrt(1 - d2) * light[2]) /
      Math.hypot(...light);
    return 0.04 + 0.92 * Math.max(0, facing);
  }
  const floor = 0.27;
  if (y <= floor) return 0.14 + 0.12 * (y + 0.5);
  const sx = (x + 0.06 - 0.16) / (radius * 1.2);
  const sy = (y - floor - 0.07) / (radius * 0.3);
  if (sx * sx + sy * sy < 1) return 0.1;
  return 0.3 + (0.3 * (y - floor)) / (0.5 - floor);
}

const TONES = Float32Array.from({ length: PIXELS }, (_, i) => {
  const x = ((i % COLUMNS) + 0.5) / COLUMNS - 0.5;
  const y = (Math.floor(i / COLUMNS) + 0.5) / ROWS - 0.5;
  return Math.min(1, Math.max(0, sphere((x * COLUMNS) / ROWS, y)));
});

/**
 * The first `steps` pixels dithered in reading order: what each pixel holds
 * now (its tone plus the error it was handed) and the 1-bit output of those
 * already done.
 */
function diffuse(kernel: Kernel, steps: number) {
  const values = Float32Array.from(TONES);
  const out = new Uint8Array(PIXELS);
  for (let i = 0; i < steps; i++) {
    const x = i % COLUMNS;
    const y = Math.floor(i / COLUMNS);
    out[i] = values[i] >= 0.5 ? 1 : 0;
    const error = values[i] - out[i];
    for (const [dx, dy, weight] of kernel.taps) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || nx >= COLUMNS || ny >= ROWS) continue;
      values[ny * COLUMNS + nx] += (error * weight) / kernel.divisor;
    }
  }
  return { values, out };
}

const percent = (value: number) => `${Math.round(value * 100)}%`;

/**
 * Error diffusion, slowed down: a shaded sphere scanned one pixel at a time,
 * each rounded to black or white with its error handed to the neighbors
 * the kernel names. Plays while in view (paused, at the end, for reduced
 * motion); the scrubber steps through it.
 */
export function DiffusionDemo({ children }: { children?: ReactNode }) {
  const reducedMotion = usePrefersReducedMotion();
  const [kernelId, setKernelId] = useState(KERNELS[0].id);
  const kernel = KERNELS.find((k) => k.id === kernelId) ?? KERNELS[0];
  const [step, setStep] = useState(PIXELS);
  // null: follow the motion preference and the viewport.
  const [choice, setChoice] = useState<boolean | null>(null);
  const [visible, setVisible] = useState(false);
  const playing = (choice ?? !reducedMotion) && visible;
  const canvas = useRef<HTMLCanvasElement>(null);

  const done = Math.min(PIXELS, Math.floor(step));
  const { values, out } = useMemo(() => diffuse(kernel, done), [kernel, done]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Scans at SPEED pixels a second, holds the result, then starts over.
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const advance = ((now - last) / 1000) * SPEED;
      last = now;
      setStep((current) => {
        const next = current + advance;
        return next >= END ? 0 : next;
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    const styles = getComputedStyle(canvas.current!);
    const ink = styles.getPropertyValue("--fg").trim() || "#f2f2f2";
    const paper = styles.getPropertyValue("--surface").trim() || "#151515";
    const black = styles.getPropertyValue("--well").trim() || "#0e0e0e";
    const pitch = CELL + GAP;
    context.fillStyle = paper;
    context.fillRect(0, 0, context.canvas.width, context.canvas.height);
    for (let i = 0; i < PIXELS; i++) {
      const x = (i % COLUMNS) * pitch + GAP;
      const y = Math.floor(i / COLUMNS) * pitch + GAP;
      if (i < done) {
        context.fillStyle = out[i] ? ink : black;
      } else {
        const gray = Math.round(48 + Math.min(1, Math.max(0, values[i])) * 170);
        context.fillStyle = `rgb(${gray} ${gray} ${gray})`;
      }
      context.fillRect(x, y, CELL, CELL);
    }
    if (done < PIXELS) {
      const x = (done % COLUMNS) * pitch + GAP;
      const y = Math.floor(done / COLUMNS) * pitch + GAP;
      context.strokeStyle = ink;
      context.lineWidth = 2;
      context.strokeRect(x + 1, y + 1, CELL - 2, CELL - 2);
    }
  }, [values, out, done]);

  let toneIn = 0;
  let toneOut = 0;
  for (let i = 0; i < done; i++) {
    toneIn += TONES[i];
    toneOut += out[i];
  }
  const position =
    done < PIXELS
      ? `Row ${Math.floor(done / COLUMNS) + 1} of ${ROWS} · pixel ${(done % COLUMNS) + 1} of ${COLUMNS}`
      : `All ${PIXELS} pixels done`;

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
      <div className="flex flex-col gap-6 lg:col-span-5">
        {children}
        <Segmented
          label="Error diffusion"
          options={KERNELS.map((k) => ({
            value: k.id,
            label: k.short ? (
              <>
                <span className="max-sm:hidden">{k.name}</span>
                <span className="sm:hidden">{k.short}</span>
              </>
            ) : (
              k.name
            ),
          }))}
          value={kernel.id}
          onChange={(next) => {
            setKernelId(next);
            setStep(choice === false ? PIXELS : 0);
          }}
          className="self-start max-sm:w-full"
        />
        <div className="flex flex-wrap items-start gap-5">
          <KernelGrid kernel={kernel} />
          <p className="text-hint text-fg-muted max-w-56">{kernel.note}</p>
        </div>
      </div>

      <figure className="flex flex-col gap-3 lg:col-span-7">
        <canvas
          ref={canvas}
          width={COLUMNS * (CELL + GAP) + GAP}
          height={ROWS * (CELL + GAP) + GAP}
          role="img"
          aria-label={`A shaded sphere, ${COLUMNS} by ${ROWS} pixels, dithered with ${kernel.name}: ${done} of ${PIXELS} pixels done.`}
          className="pixelated h-auto w-full"
        />
        <div className="flex items-center gap-4">
          <Button
            variant="quiet"
            size="icon-sm"
            aria-label={playing ? "Pause the scan" : "Play the scan"}
            onClick={() => {
              if (!playing && done >= PIXELS) setStep(0);
              setChoice(!playing);
              if (!visible) setVisible(true);
            }}
          >
            {playing ? (
              <Pause aria-hidden="true" />
            ) : (
              <Play aria-hidden="true" />
            )}
          </Button>
          {/* Native, so the landing doesn't load the slider's script. */}
          <input
            type="range"
            aria-label="Pixels scanned"
            min={0}
            max={PIXELS}
            step={1}
            value={done}
            onChange={(event) => {
              setChoice(false);
              setStep(Number(event.target.value));
            }}
            className="range-hairline min-w-0 flex-1"
          />
        </div>
        <figcaption className="text-readout text-fg-muted flex flex-wrap justify-between gap-x-4 gap-y-1">
          <span>{position}</span>
          <span>
            {done > 0
              ? `Tone in ${percent(toneIn / done)} · out ${percent(toneOut / done)}`
              : "Tone in – · out –"}
          </span>
        </figcaption>
      </figure>
    </div>
  );
}

/** The kernel's footprint: the pixel, done neighbors and each one's share. */
function KernelGrid({ kernel }: { kernel: Kernel }) {
  const xs = kernel.taps.map(([dx]) => dx);
  const ys = kernel.taps.map(([, dy]) => dy);
  const left = Math.min(0, ...xs);
  const right = Math.max(0, ...xs);
  const bottom = Math.max(0, ...ys);
  const rows = [];
  for (let dy = 0; dy <= bottom; dy++) {
    const cells = [];
    for (let dx = left; dx <= right; dx++) {
      const tap = kernel.taps.find(([x, y]) => x === dx && y === dy);
      const pixel = dx === 0 && dy === 0;
      cells.push(
        <span
          key={dx}
          className={
            pixel
              ? "bg-fg text-on-primary grid size-12 place-items-center"
              : tap
                ? "border-line-strong text-fg grid size-12 place-items-center border"
                : "bg-well size-12"
          }
        >
          {pixel ? "pixel" : tap ? `${tap[2]}/${kernel.divisor}` : null}
        </span>,
      );
    }
    rows.push(
      <span key={dy} className="flex gap-1">
        {cells}
      </span>,
    );
  }
  return (
    <span
      aria-hidden="true"
      className="text-readout flex shrink-0 flex-col gap-1"
    >
      {rows}
    </span>
  );
}
