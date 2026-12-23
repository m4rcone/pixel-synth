import type { ReactNode } from "react";
import type { AlgorithmMethodTexts } from "@/i18n/en/algorithm-method";
import type { Locale } from "@/i18n/locale";
import { methodTexts } from "@/i18n/pages";
import type { AlgorithmId } from "@/lib/algorithms";
import {
  asciiRamp,
  CELL,
  cellCharacter,
  glyphPicture,
} from "@/lib/editor/ascii";
import { RIEMERSMA_QUEUE, RIEMERSMA_WEIGHTS } from "@/lib/editor/diffuse";
import { getMethod, screenSpot } from "@/lib/editor/dither";
import {
  DOT_CLASSES,
  hilbertOrder,
  OSTROMOUKHOV,
  type ErrorKernel,
  type ThresholdMatrix,
} from "@/lib/editor/matrices";
import { HATCH_START, screenThreshold } from "@/lib/editor/screen";
import { DEFAULT_SETTINGS } from "@/lib/editor/settings";
import { cn } from "@/lib/utils";

type Method = ReturnType<typeof getMethod>;
type DiagramTexts = AlgorithmMethodTexts["diagrams"];

/** Largest matrix shown in full; bigger ones show their top-left corner. */
const MAX_MATRIX = 8;

/** Distinct gray levels an 8-bit image can show. */
const INPUT_LEVELS = 256;

type Facts = { label: string; value: string }[];

/** Rows of the fact sheet that come from the engine's own data. */
export function methodFacts(algorithm: AlgorithmId, locale: Locale): Facts {
  const { facts: t } = methodTexts(locale);
  const method = getMethod(algorithm);
  return [
    ...methodRows(method, t),
    { label: t.scan, value: t.scans[scanOrder(method)] },
  ];
}

function methodRows(method: Method, t: AlgorithmMethodTexts["facts"]): Facts {
  if (method.kind === "diffusion" && method.variable) {
    return [
      { label: t.neighbors, value: String(method.kernel.taps.length) },
      { label: t.weights, value: t.byGray },
    ];
  }
  if (method.kind === "diffusion") {
    const { taps, divisor } = method.kernel;
    const carried = taps.reduce((sum, [, , weight]) => sum + weight, 0);
    return [
      { label: t.neighbors, value: String(taps.length) },
      {
        label: t.carried,
        value: carried === divisor ? t.all : `${carried}/${divisor}`,
      },
    ];
  }
  if (method.kind === "curve") {
    return [{ label: t.memory, value: t.pixels(RIEMERSMA_QUEUE) }];
  }
  if (method.kind === "dots") {
    return [
      {
        label: t.classes,
        value: `${DOT_CLASSES.size}×${DOT_CLASSES.size}`,
      },
    ];
  }
  if (method.kind === "ordered") {
    const { size } = method.matrix();
    return [
      { label: t.matrix, value: `${size}×${size}` },
      {
        label: t.levels,
        value: String(Math.min(size * size + 1, INPUT_LEVELS)),
      },
      ...(method.mix
        ? [
            {
              label: t.mix,
              value: t.mixed(method.mix === "knoll" ? size * size : 2),
            },
          ]
        : []),
    ];
  }
  if (method.kind === "screen") {
    const { size, angle } = DEFAULT_SETTINGS.screen;
    return [
      {
        label: method.draws === "dots" ? t.dots : t.lines,
        value: t.screen(size, angle),
      },
    ];
  }
  if (method.kind === "ascii") {
    return [
      { label: t.cell, value: `${CELL.width}×${CELL.height} px` },
      method.outline
        ? { label: t.edges, value: t.sobel }
        : {
            label: t.ramp,
            value: t.characters(asciiRamp(DEFAULT_SETTINGS.ascii).length),
          },
    ];
  }
  return [{ label: t.thresholds, value: t.random }];
}

function scanOrder(
  method: Method,
): keyof AlgorithmMethodTexts["facts"]["scans"] {
  if (method.kind === "diffusion") {
    return method.serpentine ? "serpentine" : "raster";
  }
  if (method.kind === "curve") return "curve";
  if (method.kind === "dots") return "classes";
  return "any";
}

/** The rule that decides each pixel, as a small diagram with a note. */
export function MethodDiagram({
  algorithm,
  locale,
}: {
  algorithm: AlgorithmId;
  locale: Locale;
}) {
  const { title, diagram, note } = describe(
    getMethod(algorithm),
    methodTexts(locale).diagrams,
  );
  return (
    <figure className="flex flex-col gap-3.5">
      <figcaption className="text-section">{title}</figcaption>
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        {diagram}
        <p className="text-fg-muted min-w-40 flex-1 basis-40 text-sm leading-relaxed">
          {note}
        </p>
      </div>
    </figure>
  );
}

function describe(
  method: Method,
  t: DiagramTexts,
): {
  title: string;
  diagram: ReactNode;
  note: string;
} {
  if (method.kind === "diffusion" && method.variable) {
    return {
      title: t.variable.title,
      diagram: <VariableTable t={t.variable} />,
      note: t.variable.note(OSTROMOUKHOV.length),
    };
  }
  if (method.kind === "diffusion") {
    const { taps, divisor } = method.kernel;
    const carried = taps.reduce((sum, [, , weight]) => sum + weight, 0);
    return {
      title: t.weights.title,
      diagram: <KernelGrid kernel={method.kernel} t={t.weights} />,
      note: [
        t.weights.note(divisor),
        carried < divisor &&
          t.weights.dropped(`${divisor - carried}/${divisor}`),
        method.serpentine && t.weights.mirrored,
      ]
        .filter(Boolean)
        .join(" "),
    };
  }
  if (method.kind === "curve") {
    const side = 8;
    const order = hilbertOrder(side, side);
    const ranks = new Uint16Array(side * side);
    order.forEach((p, step) => (ranks[p] = step));
    return {
      title: t.curve.title,
      diagram: (
        <MatrixTable
          matrix={{ size: side, ranks }}
          shown={side}
          caption={t.curve.caption(side)}
          t={t}
        />
      ),
      note: t.curve.note(
        side,
        RIEMERSMA_QUEUE,
        RIEMERSMA_WEIGHTS[RIEMERSMA_QUEUE - 1],
      ),
    };
  }
  if (method.kind === "dots") {
    return {
      title: t.classes.title,
      diagram: (
        <MatrixTable
          matrix={DOT_CLASSES}
          shown={DOT_CLASSES.size}
          caption={t.classes.caption}
          t={t}
        />
      ),
      note: t.classes.note(DOT_CLASSES.size),
    };
  }
  if (method.kind === "ordered") {
    const matrix = method.matrix();
    const { size } = matrix;
    const shown = Math.min(size, MAX_MATRIX);
    const whole = shown === size;
    return {
      title: t.matrix.title,
      diagram: (
        <MatrixTable
          matrix={matrix}
          shown={shown}
          caption={
            whole ? t.matrix.caption : t.matrix.cornerCaption(shown, size)
          }
          t={t}
        />
      ),
      note: [
        t.matrix.note(size * size - 1),
        !whole && t.matrix.corner(shown, size),
      ]
        .filter(Boolean)
        .join(" "),
    };
  }
  if (method.kind === "screen") {
    const { size, shape } = DEFAULT_SETTINGS.screen;
    const { draws } = method;
    const threshold = screenThreshold(
      { size, angle: 0 },
      screenSpot(method, shape),
      false,
    );
    const values = Array.from({ length: size * size }, (_, p) =>
      threshold(p % size, Math.floor(p / size)),
    );
    // Rank = pixels that turn white before this one; ties share a rank.
    const ranks = Uint16Array.from(values, (v) =>
      values.reduce((count, other) => count + (other < v ? 1 : 0), 0),
    );
    return {
      title: t.screen.titles[draws],
      diagram: (
        <MatrixTable
          matrix={{ size, ranks }}
          shown={size}
          caption={t.screen.caption(draws, size)}
          t={t}
        />
      ),
      note: t.screen.notes[draws](size, Math.round(HATCH_START * 100)),
    };
  }
  if (method.kind === "ascii" && method.outline) {
    const { upright, rising, level, falling } = t.edges.directions;
    return {
      title: t.edges.title,
      diagram: (
        <GlyphTable
          caption={t.edges.caption}
          characters={["|", "/", "-", "\\"]}
          label={t.edges.label}
          values={[upright, rising, level, falling]}
          t={t}
        />
      ),
      note: t.edges.note,
    };
  }
  if (method.kind === "ascii") {
    const ramp = Array.from(asciiRamp(DEFAULT_SETTINGS.ascii), cellCharacter);
    return {
      title: t.ramp.title,
      diagram: (
        <GlyphTable
          caption={t.ramp.caption}
          characters={ramp}
          label={t.ramp.label}
          values={ramp.map((character) => String(inkOf(character)))}
          t={t}
        />
      ),
      note: t.ramp.note(`${CELL.width}×${CELL.height}`, ramp.length),
    };
  }
  return { title: t.random.title, diagram: null, note: t.random.note };
}

/** Pixels a character inks in its cell. */
const inkOf = (character: string) =>
  glyphPicture(character).join("").split("#").length - 1;

/**
 * Characters of the built-in font, each drawn pixel by pixel over its name
 * and a value.
 */
function GlyphTable({
  caption,
  characters,
  label,
  values,
  t,
}: {
  caption: string;
  characters: string[];
  label: string;
  values: string[];
  t: DiagramTexts;
}) {
  return (
    <table className="shrink-0 border-collapse">
      <caption className="sr-only">{caption}</caption>
      <tbody>
        <tr>
          <th scope="row" className="sr-only">
            {t.character}
          </th>
          {characters.map((character) => (
            <td key={character} className="xs:px-1 px-0.5 pb-2 text-center">
              <svg
                viewBox={`0 0 ${CELL.width} ${CELL.height}`}
                className="bg-well text-fg mx-auto h-8 w-6"
                shapeRendering="crispEdges"
                aria-hidden="true"
              >
                {glyphPicture(character).map((row, y) =>
                  [...row].map(
                    (pixel, x) =>
                      pixel === "#" && (
                        <rect
                          key={`${x} ${y}`}
                          x={x}
                          y={y}
                          width={1}
                          height={1}
                          fill="currentColor"
                        />
                      ),
                  ),
                )}
              </svg>
              <span className="sr-only">
                {character === " " ? t.space : character}
              </span>
            </td>
          ))}
        </tr>
        <tr>
          <th scope="row" className="sr-only">
            {label}
          </th>
          {values.map((value, index) => (
            <td
              key={characters[index]}
              className="text-readout text-fg-muted xs:px-1 px-0.5 text-center"
            >
              {value}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

/** A grid's column names, for a screen reader: the eye sees where each is. */
function ColumnNames({ names }: { names: string[] }) {
  return (
    <thead className="sr-only">
      <tr>
        <td />
        {names.map((name) => (
          <th key={name} scope="col">
            {name}
          </th>
        ))}
      </tr>
    </thead>
  );
}

function RowName({ children }: { children: string }) {
  return (
    <th scope="row" className="sr-only">
      {children}
    </th>
  );
}

/** The kernel's footprint: done pixels, the current one, and the shares. */
function KernelGrid({
  kernel,
  t,
}: {
  kernel: ErrorKernel;
  t: DiagramTexts["weights"];
}) {
  const xs = kernel.taps.map(([dx]) => dx);
  const minX = Math.min(0, ...xs);
  const maxX = Math.max(...xs);
  const maxY = Math.max(...kernel.taps.map(([, dy]) => dy));
  const columns = maxX - minX + 1;
  const weightAt = (dx: number, dy: number) =>
    kernel.taps.find(([x, y]) => x === dx && y === dy)?.[2];
  // Wide kernels get smaller cells, so they keep beside their note.
  const cell = cn(
    "text-center font-mono",
    columns <= 3 ? "size-14 text-sm" : "size-11 text-readout",
  );

  return (
    <table className="-m-1 shrink-0 border-separate border-spacing-1">
      <caption className="sr-only">{t.caption(kernel.divisor)}</caption>
      <ColumnNames
        names={Array.from({ length: columns }, (_, i) => t.columns(minX + i))}
      />
      <tbody>
        {Array.from({ length: maxY + 1 }, (_, dy) => (
          <tr key={dy}>
            <RowName>{t.rows(dy)}</RowName>
            {Array.from({ length: columns }, (_, i) => {
              const dx = minX + i;
              const weight = weightAt(dx, dy);
              if (dx === 0 && dy === 0) {
                return (
                  <td key={dx} className={cn(cell, "bg-fg text-on-primary")}>
                    <span aria-hidden="true">{t.pixel}</span>
                    <span className="sr-only">{t.current}</span>
                  </td>
                );
              }
              if (weight) {
                return (
                  <td key={dx} className={cn(cell, "border-fg text-fg border")}>
                    {weight}/{kernel.divisor}
                  </td>
                );
              }
              // Pixels already processed sit on the mat; the rest are blank.
              return (
                <td
                  key={dx}
                  className={cn(cell, dy === 0 && dx < 0 && "bg-well")}
                />
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Gray levels whose Ostromoukhov weights are listed. */
const VARIABLE_LEVELS = [0, 16, 32, 64, 96, 127];

/** Ostromoukhov's three taps and their weights at a few gray levels. */
function VariableTable({ t }: { t: DiagramTexts["variable"] }) {
  const percent = (part: number, sum: number) =>
    `${Math.round((part / sum) * 100)}%`;
  const columns = [
    ["→", t.next],
    ["↙", t.behind],
    ["↓", t.below],
  ];

  return (
    <table className="text-readout shrink-0 border-collapse">
      <caption className="sr-only">{t.caption}</caption>
      <thead>
        <tr className="border-line border-b">
          <th
            scope="col"
            className="text-fg-muted py-2 pr-5 text-left font-normal"
          >
            {t.gray}
          </th>
          {columns.map(([arrow, name]) => (
            <th
              key={name}
              scope="col"
              className="text-fg-muted px-3 py-2 text-right font-normal"
            >
              <span aria-hidden="true">{arrow}</span>
              <span className="sr-only">{name}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {VARIABLE_LEVELS.map((level) => {
          const [right, downLeft, down, sum] = OSTROMOUKHOV[level];
          return (
            <tr key={level} className="border-line border-b">
              <th scope="row" className="py-2 pr-5 text-left font-normal">
                {level}
              </th>
              {[right, downLeft, down].map((part, k) => (
                <td key={k} className="px-3 py-2 text-right">
                  {percent(part, sum)}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function MatrixTable({
  matrix,
  shown,
  caption,
  t,
}: {
  matrix: ThresholdMatrix;
  shown: number;
  caption: string;
  t: DiagramTexts;
}) {
  const levels = matrix.size * matrix.size;

  return (
    <table className="shrink-0 border-collapse">
      <caption className="sr-only">{caption}</caption>
      <ColumnNames
        names={Array.from({ length: shown }, (_, x) => t.column(x + 1))}
      />
      <tbody>
        {Array.from({ length: shown }, (_, y) => (
          <tr key={y}>
            <RowName>{t.row(y + 1)}</RowName>
            {Array.from({ length: shown }, (_, x) => {
              const rank = matrix.ranks[y * matrix.size + x];
              const t = (rank + 0.5) / levels;
              return (
                <td
                  key={x}
                  className="text-readout xs:size-10 size-9 text-center"
                  // Ink over the paper, lighter as the rank rises; it stays
                  // dark enough for the text to keep 5:1. A plain rgb(), so
                  // axe can measure the contrast.
                  style={{
                    background: `rgb(242 242 242 / ${(0.04 + t * 0.32).toFixed(3)})`,
                  }}
                >
                  {rank}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Offset in pseudocode, padded so the columns line up: "x+1", "y  ". */
const offset = (axis: string, d: number) =>
  d === 0 ? `${axis}  ` : `${axis}${d > 0 ? "+" : "-"}${Math.abs(d)}`;

/** The algorithm as pseudocode, written from the engine's own data. */
function pseudocode(algorithm: AlgorithmId, locale: Locale): string[] {
  const { code: t } = methodTexts(locale);
  const method = getMethod(algorithm);
  const cell = `${CELL.width}×${CELL.height}`;
  switch (method.kind) {
    case "diffusion": {
      if (method.variable) return t.variable();
      const { taps, divisor } = method.kernel;
      return t.diffusion(
        method.serpentine,
        taps.map(([dx, dy, weight]) => ({
          x: offset("x", dx),
          y: offset("y", dy),
          share: `${weight}/${divisor}`,
        })),
      );
    }
    case "curve":
      return t.curve(RIEMERSMA_QUEUE, Array.from(RIEMERSMA_WEIGHTS));
    case "dots":
      return t.classes(DOT_CLASSES.size);
    case "ordered":
      return method.mix ? t[method.mix]() : t.matrix(method.matrix().size);
    case "ascii":
      return method.outline ? t.edges(cell) : t.ascii(cell);
    case "screen":
      return method.draws === "hatch"
        ? t.hatch(HATCH_START)
        : t[method.draws]();
    default:
      return t.random();
  }
}

export function AlgorithmPseudocode({
  algorithm,
  locale,
}: {
  algorithm: AlgorithmId;
  locale: Locale;
}) {
  return (
    <figure className="flex min-w-0 flex-col gap-3.5">
      <pre
        // Long lines scroll on phones; focusable so keyboards can too.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="bg-well text-fg focus-visible:ring-focus text-ui overflow-x-auto rounded-xl p-5 font-mono leading-5.5 focus-visible:ring-2 focus-visible:outline-none sm:p-7"
      >
        <code>
          {pseudocode(algorithm, locale).map((line, index) => {
            const at = line.indexOf("#");
            const code = at < 0 ? line : line.slice(0, at);
            return (
              <span key={index} className="block">
                <span
                  aria-hidden="true"
                  className="text-fg-subtle mr-5 inline-block w-5 text-right select-none"
                >
                  {index + 1}
                </span>
                {code}
                {at >= 0 && (
                  <span className="text-fg-muted">{line.slice(at)}</span>
                )}
              </span>
            );
          })}
        </code>
      </pre>
      <figcaption className="text-fg-muted text-sm leading-relaxed">
        {methodTexts(locale).code.caption}
      </figcaption>
    </figure>
  );
}
