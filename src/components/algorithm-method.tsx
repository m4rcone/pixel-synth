import type { ReactNode } from "react";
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

/** Largest matrix shown in full; bigger ones show their top-left corner. */
const MAX_MATRIX = 8;

/** Distinct gray levels an 8-bit image can show. */
const INPUT_LEVELS = 256;

/** Rows of the fact sheet that come from the engine's own data. */
export function methodFacts(
  algorithm: AlgorithmId,
): { label: string; value: string }[] {
  const method = getMethod(algorithm);
  return [...methodRows(method), { label: "Scan", value: scanOrder(method) }];
}

function methodRows(method: Method): { label: string; value: string }[] {
  if (method.kind === "diffusion" && method.variable) {
    return [
      { label: "Neighbors", value: String(method.kernel.taps.length) },
      { label: "Weights", value: "By gray level" },
    ];
  }
  if (method.kind === "diffusion") {
    const { taps, divisor } = method.kernel;
    const carried = taps.reduce((sum, [, , weight]) => sum + weight, 0);
    return [
      { label: "Neighbors", value: String(taps.length) },
      {
        label: "Error carried",
        value: carried === divisor ? "All" : `${carried}/${divisor}`,
      },
    ];
  }
  if (method.kind === "curve") {
    return [{ label: "Error memory", value: `${RIEMERSMA_QUEUE} pixels` }];
  }
  if (method.kind === "dots") {
    return [
      {
        label: "Class matrix",
        value: `${DOT_CLASSES.size}×${DOT_CLASSES.size}`,
      },
    ];
  }
  if (method.kind === "ordered") {
    const { size } = method.matrix();
    return [
      { label: "Matrix", value: `${size}×${size}` },
      {
        label: "Gray levels",
        value: String(Math.min(size * size + 1, INPUT_LEVELS)),
      },
      ...(method.mix
        ? [
            {
              label: "Color mix",
              value:
                method.mix === "knoll"
                  ? `${size * size} palette colors`
                  : "2 palette colors",
            },
          ]
        : []),
    ];
  }
  if (method.kind === "screen") {
    const { size, angle } = DEFAULT_SETTINGS.screen;
    return [
      {
        label: method.draws === "dots" ? "Default screen" : "Default lines",
        value: `${size} px at ${angle}°`,
      },
    ];
  }
  if (method.kind === "ascii") {
    return [
      { label: "Cell", value: `${CELL.width}×${CELL.height} px` },
      method.outline
        ? { label: "Edge filter", value: "Sobel, 3×3" }
        : {
            label: "Default ramp",
            value: `${asciiRamp(DEFAULT_SETTINGS.ascii).length} characters`,
          },
    ];
  }
  return [{ label: "Thresholds", value: "Random, seeded" }];
}

function scanOrder(method: Method) {
  if (method.kind === "diffusion") {
    return method.serpentine ? "Serpentine" : "Left to right";
  }
  if (method.kind === "curve") return "Hilbert curve";
  if (method.kind === "dots") return "Class by class";
  return "Any order";
}

/** The rule that decides each pixel, as a small diagram with a note. */
export function MethodDiagram({ algorithm }: { algorithm: AlgorithmId }) {
  const { title, diagram, note } = describe(getMethod(algorithm));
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

function describe(method: Method): {
  title: string;
  diagram: ReactNode;
  note: string;
} {
  if (method.kind === "diffusion" && method.variable) {
    return {
      title: "Weights by gray level",
      diagram: <VariableTable />,
      note: `Shares of the error at a few of ${OSTROMOUKHOV.length} levels from black to mid-gray; lighter grays mirror darker ones.`,
    };
  }
  if (method.kind === "diffusion") {
    const { taps, divisor } = method.kernel;
    const carried = taps.reduce((sum, [, , weight]) => sum + weight, 0);
    return {
      title: "Error weights",
      diagram: <KernelGrid kernel={method.kernel} />,
      note: [
        `Shares of the rounding error, in ${parts(divisor)}.`,
        carried < divisor &&
          `The other ${divisor - carried}/${divisor} is dropped.`,
        method.serpentine && "Mirrored on right-to-left rows.",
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
      title: "Visiting order",
      diagram: (
        <MatrixTable
          matrix={{ size: side, ranks }}
          shown={side}
          caption={`Visiting order of a Hilbert curve over ${side}×${side} pixels`}
        />
      ),
      note: `How a Hilbert curve walks ${side}×${side} pixels. Each pixel gets the weighted errors of the last ${RIEMERSMA_QUEUE}, the newest ${RIEMERSMA_WEIGHTS[RIEMERSMA_QUEUE - 1]} times the oldest.`,
    };
  }
  if (method.kind === "dots") {
    return {
      title: "Class matrix",
      diagram: (
        <MatrixTable
          matrix={DOT_CLASSES}
          shown={DOT_CLASSES.size}
          caption="Knuth’s class matrix: the order pixels are settled in"
        />
      ),
      note: `The order pixels are settled in, class 0 first, in every ${DOT_CLASSES.size}×${DOT_CLASSES.size} tile. Error only flows to higher classes.`,
    };
  }
  if (method.kind === "ordered") {
    const matrix = method.matrix();
    const shown = Math.min(matrix.size, MAX_MATRIX);
    const corner =
      shown < matrix.size
        ? ` Top-left ${shown}×${shown} of ${matrix.size}×${matrix.size}.`
        : "";
    return {
      title: "Threshold matrix",
      diagram: (
        <MatrixTable
          matrix={matrix}
          shown={shown}
          caption={`Threshold ranks${corner ? `, top-left ${shown}×${shown} of ${matrix.size}×${matrix.size}` : ""}`}
        />
      ),
      note: `Ranks 0 to ${matrix.size * matrix.size - 1}, tiled across the image: a pixel turns white once its brightness passes its rank.${corner}`,
    };
  }
  if (method.kind === "screen") {
    const { size, shape } = DEFAULT_SETTINGS.screen;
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
      title:
        method.draws === "dots"
          ? "Screen cell"
          : method.draws === "lines"
            ? "Line cell"
            : "Hatch cell",
      diagram: (
        <MatrixTable
          matrix={{ size, ranks }}
          shown={size}
          caption={`Threshold ranks of one ${size}×${size} ${method.draws === "dots" ? "dot" : method.draws === "lines" ? "line" : "hatch"} cell at 0°`}
        />
      ),
      note:
        method.draws === "dots"
          ? `Ranks in one ${size}×${size} cell at 0°: the center inks first, and the dot grows as the tone darkens.`
          : method.draws === "lines"
            ? `Ranks across one ${size}-pixel line spacing at 0°: the middle inks first, and the line widens as the tone darkens.`
            : `Ranks in one ${size}×${size} cell at 0°: the middle rows ink first, a line that widens; at ${Math.round(HATCH_START * 100)}% ink the middle columns start across it, and once both are as thick they widen together.`,
    };
  }
  if (method.kind === "ascii" && method.outline) {
    return {
      title: "Line characters",
      diagram: (
        <GlyphTable
          caption="The line character of each edge direction"
          characters={["|", "/", "-", "\\"]}
          label="Edge"
          values={["Upright", "Rising", "Level", "Falling"]}
        />
      ),
      note: "The character a cell takes when an edge crosses it, by the edge’s direction; each covers 45°. The other cells take a character by tone.",
    };
  }
  if (method.kind === "ascii") {
    const ramp = Array.from(asciiRamp(DEFAULT_SETTINGS.ascii), cellCharacter);
    return {
      title: "Character ramp",
      diagram: (
        <GlyphTable
          caption="The standard ramp, lightest first, with the pixels each character inks"
          characters={ramp}
          label="Ink"
          values={ramp.map((character) => String(inkOf(character)))}
        />
      ),
      note: `The standard ramp, sorted by the pixels each character inks in its ${CELL.width}×${CELL.height} cell. The ${ramp.length} characters share the tones equally, from blank to full.`,
    };
  }
  return {
    title: "Thresholds",
    diagram: null,
    note: "A random threshold for every pixel, from a seeded generator: the grain holds still while you edit, and Reroll draws a new one.",
  };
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
}: {
  caption: string;
  characters: string[];
  label: string;
  values: string[];
}) {
  return (
    <table className="shrink-0 border-collapse">
      <caption className="sr-only">{caption}</caption>
      <tbody>
        <tr>
          <th scope="row" className="sr-only">
            Character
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
                {character === " " ? "Space" : character}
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

/** "sixteenths", "42nds": what a kernel's weights are counted in. */
function parts(divisor: number) {
  const words: Record<number, string> = {
    2: "halves",
    3: "thirds",
    4: "quarters",
    5: "fifths",
    6: "sixths",
    8: "eighths",
    16: "sixteenths",
  };
  if (words[divisor]) return words[divisor];
  const last = divisor % 10;
  const teen = divisor % 100 >= 11 && divisor % 100 <= 13;
  const suffix =
    !teen && last === 1 ? "sts" : !teen && last === 2 ? "nds" : "ths";
  return `${divisor}${suffix}`;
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

/** Where a pixel is from the current one: "2 left", "1 below". */
const place = (steps: number, before: string, after: string, here: string) =>
  steps === 0 ? here : `${Math.abs(steps)} ${steps < 0 ? before : after}`;

/** The kernel's footprint: done pixels, the current one, and the shares. */
function KernelGrid({ kernel }: { kernel: ErrorKernel }) {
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
      <caption className="sr-only">
        Error diffusion weights, as a fraction of {kernel.divisor}, by position
        relative to the current pixel
      </caption>
      <ColumnNames
        names={Array.from({ length: columns }, (_, i) =>
          place(minX + i, "left", "right", "Same column"),
        )}
      />
      <tbody>
        {Array.from({ length: maxY + 1 }, (_, dy) => (
          <tr key={dy}>
            <RowName>{place(dy, "above", "below", "Same row")}</RowName>
            {Array.from({ length: columns }, (_, i) => {
              const dx = minX + i;
              const weight = weightAt(dx, dy);
              if (dx === 0 && dy === 0) {
                return (
                  <td key={dx} className={cn(cell, "bg-fg text-on-primary")}>
                    <span aria-hidden="true">pixel</span>
                    <span className="sr-only">Current pixel</span>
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
function VariableTable() {
  const percent = (part: number, sum: number) =>
    `${Math.round((part / sum) * 100)}%`;
  const columns = [
    ["→", "Next pixel"],
    ["↙", "Below, behind"],
    ["↓", "Below"],
  ];

  return (
    <table className="text-readout shrink-0 border-collapse">
      <caption className="sr-only">
        Share of the error each neighbor receives, by gray level
      </caption>
      <thead>
        <tr className="border-line border-b">
          <th
            scope="col"
            className="text-fg-muted py-2 pr-5 text-left font-normal"
          >
            Gray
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
}: {
  matrix: ThresholdMatrix;
  shown: number;
  caption: string;
}) {
  const levels = matrix.size * matrix.size;

  return (
    <table className="shrink-0 border-collapse">
      <caption className="sr-only">{caption}</caption>
      <ColumnNames
        names={Array.from({ length: shown }, (_, x) => `Column ${x + 1}`)}
      />
      <tbody>
        {Array.from({ length: shown }, (_, y) => (
          <tr key={y}>
            <RowName>{`Row ${y + 1}`}</RowName>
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
export function pseudocode(algorithm: AlgorithmId): string {
  const method = getMethod(algorithm);

  if (method.kind === "diffusion" && method.variable) {
    return [
      "W = 128 rows of weights (r, dl, d), black to mid-gray",
      "for each row y, top to bottom:",
      "  # odd rows go right to left, mirroring dx",
      "  for each x in the row:",
      "    old = pixel[x][y]",
      "    level = original[x][y]  # 0…255",
      "    (r, dl, d) = W[min(level, 255 - level)]",
      "    new = nearest_color(old)",
      "    pixel[x][y] = new",
      "    error = (old - new) / (r + dl + d)",
      "    pixel[x+1][y  ] += error * r",
      "    pixel[x-1][y+1] += error * dl",
      "    pixel[x  ][y+1] += error * d",
    ].join("\n");
  }

  if (method.kind === "curve") {
    return [
      `queue = last ${RIEMERSMA_QUEUE} errors, oldest first, all 0`,
      `w = ${Array.from(RIEMERSMA_WEIGHTS).join(", ")}`,
      "for each pixel along a Hilbert curve:",
      `  old = pixel + sum(queue[i] * w[i]) / ${RIEMERSMA_WEIGHTS[RIEMERSMA_QUEUE - 1]}`,
      "  new = nearest_color(old)",
      "  drop the oldest error",
      "  queue.append(pixel - new)  # the original value",
      "  pixel = new",
    ].join("\n");
  }

  if (method.kind === "dots") {
    return [
      `C = ${DOT_CLASSES.size}×${DOT_CLASSES.size} class matrix, tiled`,
      `for each class k = 0 … ${DOT_CLASSES.size * DOT_CLASSES.size - 1}:`,
      "  for each pixel (x, y) with C[x][y] = k:",
      "    old = pixel[x][y]",
      "    new = nearest_color(old)",
      "    pixel[x][y] = new",
      "    later = neighbors with C > k",
      "    # 2 for sides, 1 for corners",
      "    for each n in later:",
      "      pixel[n] += (old - new) * weight[n] / sum(weight[later])",
    ].join("\n");
  }

  if (method.kind === "diffusion") {
    const { kernel, serpentine } = method;
    return [
      "for each row y, top to bottom:",
      ...(serpentine
        ? [
            "  # odd rows go right to left, mirroring dx",
            "  for each x in the row:",
          ]
        : ["  for each x, left to right:"]),
      "    old = pixel[x][y]",
      "    new = nearest_color(old)",
      "    pixel[x][y] = new",
      "    error = old - new",
      ...kernel.taps.map(
        ([dx, dy, weight]) =>
          `    pixel[${offset("x", dx)}][${offset("y", dy)}] += error * ${weight}/${kernel.divisor}`,
      ),
    ].join("\n");
  }

  const decide = "  pixel = gray < t ? black : white";
  const withPalette =
    "# with a palette, t shifts the color before nearest_color";

  if (method.kind === "ordered" && method.mix === "knoll") {
    return [
      "M = 4×4 matrix of ranks 0…15",
      "for each color c in the image:",
      "  mix = [], error = 0",
      "  repeat 16 times:",
      "    pick = nearest_color(c + error)",
      "    mix.append(pick)",
      "    error += c - pick",
      "  sort mix dark to light",
      "for each pixel (x, y):",
      "  pixel = mix of its color [M[y mod 4][x mod 4]]",
      "# in 1-bit, or matched by brightness: Bayer 4×4",
    ].join("\n");
  }

  if (method.kind === "ordered" && method.mix === "yliluoma") {
    return [
      "M = 8×8 matrix of ranks 0…63",
      "for each color c in the image:",
      "  for each pair (a, b) of palette colors, s = 0…64:",
      "    mixed = a + (b - a) * s / 64",
      "    score = difference(c, mixed)",
      "          + 0.1 * (|s/64 - 0.5| + 0.5) * difference(a, b)",
      "  keep the pair and s with the lowest score",
      "for each pixel (x, y):",
      "  pixel = M[y mod 8][x mod 8] < s ? b : a",
      "# in 1-bit, or matched by brightness: Bayer 8×8",
    ].join("\n");
  }

  if (method.kind === "ordered") {
    const { size } = method.matrix();
    return [
      `M = ${size}×${size} matrix of ranks 0…${size * size - 1}`,
      "for each pixel (x, y):",
      `  t = (M[y mod ${size}][x mod ${size}] + 0.5) / ${size * size} * 255`,
      decide,
      withPalette,
    ].join("\n");
  }

  if (method.kind === "ascii" && method.outline) {
    return [
      `for each cell of ${CELL.width}×${CELL.height} pixels:`,
      "  xx = yy = xy = 0",
      "  for each pixel of the cell:",
      "    (gx, gy) = Sobel gradient of the gray",
      "    xx += gx * gx;  yy += gy * gy;  xy += gx * gy",
      "  strong = xx + yy >= bar² * pixels  # bar: the Edges setting",
      "  steady = hypot(xx - yy, 2 * xy) >= 0.4 * (xx + yy)",
      "  if strong and steady:",
      "    a = atan2(2 * xy, xx - yy) / 2  # the gradient's direction",
      "    draw | / - or \\, whichever runs across a",
      "  else:",
      "    draw the cell's character by tone, as ASCII does",
    ].join("\n");
  }

  if (method.kind === "ascii") {
    return [
      "ramp = the set's characters, sorted by ink, lightest first",
      `for each cell of ${CELL.width}×${CELL.height} pixels:`,
      "  g = mean gray of the cell's pixels",
      "  t = g / 255  # or 1 - g / 255 for dark characters",
      "  n = length(ramp)",
      "  draw ramp[min(n - 1, floor(t * n))] in the cell",
      "# with a palette, a cell is two colors: the darkest behind,",
      "# and in front the one whose mix with it comes closest",
    ].join("\n");
  }

  if (method.kind === "screen" && method.draws === "hatch") {
    return [
      "for each pixel (x, y):",
      "  # u along the first lines, v across, in line spacings",
      "  (u, v) = (x, y) rotated by the screen angle",
      "  d1 = distance from v to its line's middle (0…1)",
      "  d2 = distance from u to its crossing line's middle (0…1)",
      `  # the first set waits at ${HATCH_START} for the second to catch up`,
      `  s = min(d1 <= ${HATCH_START} ? d1 : d1 + ${HATCH_START}, d2 + ${HATCH_START})`,
      "  # rank: share of pixels with a smaller s",
      "  t = 1 - rank(s)",
      "  pixel = gray < t * 255 ? ink : paper",
      withPalette,
    ].join("\n");
  }

  if (method.kind === "screen" && method.draws === "lines") {
    return [
      "for each pixel (x, y):",
      "  # u along the lines, v across, in line spacings",
      "  (u, v) = (x, y) rotated by the screen angle",
      "  v += displacement * blurred_gray / 255",
      "  v += wave * sin(2π * u / wavelength)",
      "  d = distance from v to its line's middle (0…1)",
      "  t = 1 - d",
      "  pixel = gray < t * 255 ? ink : paper",
      withPalette,
    ].join("\n");
  }

  if (method.kind === "screen") {
    return [
      "for each pixel (x, y):",
      "  (u, v) = (x, y) rotated by the angle, in cells",
      "  (a, b) = distance from its cell center (0…1)",
      "  s = spot(a, b)  # round, ellipse, square, diamond or cross",
      "  # rank: share of pixels with a smaller s",
      "  t = 1 - rank(s)  # the center inks first",
      "  pixel = gray < t * 255 ? ink : paper",
      withPalette,
    ].join("\n");
  }

  return [
    "seed the random generator",
    "for each pixel (x, y):",
    "  t = random() * 255",
    decide,
    withPalette,
  ].join("\n");
}

export function AlgorithmPseudocode({ algorithm }: { algorithm: AlgorithmId }) {
  const lines = pseudocode(algorithm).split("\n");
  return (
    <figure className="flex min-w-0 flex-col gap-3.5">
      <pre
        // Long lines scroll on phones; focusable so keyboards can too.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="bg-well text-fg focus-visible:ring-focus text-ui overflow-x-auto rounded-xl p-5 font-mono leading-5.5 focus-visible:ring-2 focus-visible:outline-none sm:p-7"
      >
        <code>
          {lines.map((line, index) => {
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
        Pseudocode, written from the weights and matrices the editor runs.
      </figcaption>
    </figure>
  );
}
