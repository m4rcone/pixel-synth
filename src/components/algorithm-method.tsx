import type { AlgorithmId } from "@/lib/algorithms";
import { RIEMERSMA_QUEUE, RIEMERSMA_WEIGHTS } from "@/lib/editor/diffuse";
import { getMethod } from "@/lib/editor/dither";
import {
  DOT_CLASSES,
  hilbertOrder,
  OSTROMOUKHOV,
  type ErrorKernel,
  type ThresholdMatrix,
} from "@/lib/editor/matrices";
import { screenThreshold } from "@/lib/editor/screen";
import { DEFAULT_SETTINGS, SCREEN_LIMITS } from "@/lib/editor/settings";

/** Largest matrix shown in full; bigger ones show their top-left corner. */
const MAX_MATRIX = 8;

/** Explains how an algorithm decides each pixel, drawn from the engine's own data. */
export function AlgorithmMethod({ algorithm }: { algorithm: AlgorithmId }) {
  const method = getMethod(algorithm);

  if (method.kind === "diffusion" && method.variable) {
    return <VariableDiagram />;
  }
  if (method.kind === "diffusion") {
    return (
      <KernelDiagram kernel={method.kernel} serpentine={method.serpentine} />
    );
  }
  if (method.kind === "curve") return <CurveDiagram />;
  if (method.kind === "dots") return <DotsDiagram />;
  if (method.kind === "ordered") {
    return <MatrixDiagram matrix={method.matrix()} mix={method.mix} />;
  }
  if (method.kind === "screen") {
    return <ScreenDiagram lines={method.lines} />;
  }
  return (
    <p className="text-paper-dim max-w-prose leading-relaxed">
      Every pixel is compared with its own random threshold between 0 and 255.
      PixelSynth seeds the generator, so the grain stays put while you adjust
      other settings; Reroll in the editor draws a new grain.
    </p>
  );
}

/** Gray levels whose Ostromoukhov weights are listed. */
const VARIABLE_LEVELS = [0, 16, 32, 64, 96, 127];

/** Ostromoukhov's three taps and their weights at a few gray levels. */
function VariableDiagram() {
  const percent = (part: number, sum: number) =>
    `${Math.round((part / sum) * 100)}%`;

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-8">
      <table className="border-line shrink-0 border-collapse border text-sm">
        <caption className="sr-only">
          Share of the error each neighbor receives, by gray level
        </caption>
        <thead>
          <tr className="border-line border-b">
            {["Gray", "Next →", "Below behind ↙", "Below ↓"].map((col) => (
              <th
                key={col}
                scope="col"
                className="text-caps text-paper-dim px-3 py-2 text-left font-normal"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {VARIABLE_LEVELS.map((level) => {
            const [right, downLeft, down, sum] = OSTROMOUKHOV[level];
            return (
              <tr key={level} className="border-line border-b">
                <th
                  scope="row"
                  className="text-readout text-paper px-3 py-2 text-left font-normal"
                >
                  {level}
                </th>
                {[right, downLeft, down].map((part, k) => (
                  <td key={k} className="text-readout text-paper px-3 py-2">
                    {percent(part, sum)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      <ul className="text-paper-dim flex max-w-prose list-disc flex-col gap-2 pl-5 leading-relaxed">
        <li>
          The error of the current pixel goes to 3 neighbors: the next pixel in
          the row, the one below and behind, and the one below. All of it is
          carried forward.
        </li>
        <li>
          Their shares change with the gray level: {OSTROMOUKHOV.length} entries
          from black to mid-gray, mirrored for the lighter half (gray level 200
          uses the weights of 55).
        </li>
        <li>
          Rows are scanned in alternating directions (serpentine); Scan order in
          the editor can switch to raster, every row left to right.
        </li>
      </ul>
    </div>
  );
}

/** Side of the Hilbert curve drawn as an example. */
const CURVE_SIDE = 8;

/** The visiting order of an 8×8 Hilbert curve, and the error queue. */
function CurveDiagram() {
  const order = hilbertOrder(CURVE_SIDE, CURVE_SIDE);
  const ranks = new Uint16Array(CURVE_SIDE * CURVE_SIDE);
  order.forEach((p, step) => (ranks[p] = step));

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-8">
      <MatrixTable
        matrix={{ size: CURVE_SIDE, ranks }}
        shown={CURVE_SIDE}
        caption={`Visiting order of a Hilbert curve over ${CURVE_SIDE}×${CURVE_SIDE} pixels`}
      />
      <ul className="text-paper-dim flex max-w-prose list-disc flex-col gap-2 pl-5 leading-relaxed">
        <li>
          Pixels are visited along a Hilbert curve, numbered here over an{" "}
          {CURVE_SIDE}×{CURVE_SIDE} square: each step goes to a neighbor, and
          every small square is finished before the next.
        </li>
        <li>
          The errors of the last {RIEMERSMA_QUEUE} pixels are kept, weighted{" "}
          {Array.from(RIEMERSMA_WEIGHTS).join(", ")} from oldest to newest, and
          their sum over {RIEMERSMA_WEIGHTS[RIEMERSMA_QUEUE - 1]} is added to
          each pixel before it is rounded.
        </li>
        <li>
          With no rows, the error spreads in every direction, so there are no
          row streaks.
        </li>
      </ul>
    </div>
  );
}

/** Knuth's class matrix and how dot diffusion uses it. */
function DotsDiagram() {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-8">
      <MatrixTable
        matrix={DOT_CLASSES}
        shown={DOT_CLASSES.size}
        caption="Knuth’s class matrix: the order pixels are settled in"
      />
      <ul className="text-paper-dim flex max-w-prose list-disc flex-col gap-2 pl-5 leading-relaxed">
        <li>
          The {DOT_CLASSES.size}×{DOT_CLASSES.size} class matrix is tiled across
          the image, and pixels are settled class by class, 0 first, in every
          tile at once.
        </li>
        <li>
          Each pixel’s error goes to its neighbors of a higher class: 2 parts to
          each one beside, above or below it, 1 part to each corner. A pixel
          with no such neighbor drops its error.
        </li>
        <li>
          Error never travels far, so the texture is even, without worms, and a
          change only affects the pixels around it.
        </li>
      </ul>
    </div>
  );
}

function KernelDiagram({
  kernel,
  serpentine,
}: {
  kernel: ErrorKernel;
  serpentine: boolean;
}) {
  const xs = kernel.taps.map(([dx]) => dx);
  const minX = Math.min(0, ...xs);
  const maxX = Math.max(...xs);
  const maxY = Math.max(...kernel.taps.map(([, dy]) => dy));
  const weightAt = (dx: number, dy: number) =>
    kernel.taps.find(([x, y]) => x === dx && y === dy)?.[2];
  const diffused = kernel.taps.reduce((sum, [, , w]) => sum + w, 0);

  const rows = Array.from({ length: maxY + 1 }, (_, dy) =>
    Array.from({ length: maxX - minX + 1 }, (_, i) => minX + i).map((dx) => ({
      dx,
      dy,
      weight: weightAt(dx, dy),
      current: dx === 0 && dy === 0,
      done: dy === 0 && dx < 0,
    })),
  );

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-8">
      <table className="border-line shrink-0 border-collapse border">
        <caption className="sr-only">
          Error diffusion weights, as a fraction of {kernel.divisor}, by
          position relative to the current pixel
        </caption>
        <tbody>
          {rows.map((row, dy) => (
            <tr key={dy}>
              {row.map((cell) =>
                cell.current ? (
                  <td
                    key={cell.dx}
                    className="border-line bg-safelight text-ink size-14 border text-center text-sm font-semibold"
                  >
                    <span aria-hidden="true">✱</span>
                    <span className="sr-only">Current pixel</span>
                  </td>
                ) : (
                  <td
                    key={cell.dx}
                    className="border-line text-readout size-14 border text-center"
                  >
                    {cell.weight ? (
                      <span className="text-paper">
                        {cell.weight}
                        <span className="text-paper-dim">
                          /{kernel.divisor}
                        </span>
                      </span>
                    ) : (
                      <span className="text-paper-dim/50" aria-hidden="true">
                        {cell.done ? "·" : ""}
                      </span>
                    )}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="text-paper-dim flex max-w-prose list-disc flex-col gap-2 pl-5 leading-relaxed">
        <li>
          The error of the current pixel is spread over {kernel.taps.length}{" "}
          neighbors that haven’t been processed yet.
        </li>
        <li>
          {diffused === kernel.divisor
            ? "All of the error is carried forward."
            : `Only ${diffused}/${kernel.divisor} of the error is carried forward — the rest is dropped, which keeps highlights and shadows crisp.`}
        </li>
        <li>
          {serpentine
            ? "Rows are scanned in alternating directions (serpentine), which avoids diagonal streaks."
            : "Every row is scanned left to right."}
        </li>
      </ul>
    </div>
  );
}

function MatrixDiagram({
  matrix,
  mix,
}: {
  matrix: ThresholdMatrix;
  mix?: "knoll" | "yliluoma";
}) {
  const shown = Math.min(matrix.size, MAX_MATRIX);
  const levels = matrix.size * matrix.size;

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-8">
      <MatrixTable
        matrix={matrix}
        shown={shown}
        caption={`Threshold ranks${
          shown < matrix.size
            ? `, top-left ${shown}×${shown} of ${matrix.size}×${matrix.size}`
            : ""
        }`}
      />
      <ul className="text-paper-dim flex max-w-prose list-disc flex-col gap-2 pl-5 leading-relaxed">
        <li>
          A {matrix.size}×{matrix.size} matrix of {levels} ranks is tiled across
          the image; a pixel turns white when its brightness exceeds the
          threshold at its position.
        </li>
        <li>
          That gives {levels + 1} distinct gray levels, each reproduced by a
          fixed dot pattern.
        </li>
        {shown < matrix.size && (
          <li>
            Showing the top-left {shown}×{shown} corner of the full{" "}
            {matrix.size}×{matrix.size} matrix.
          </li>
        )}
        {mix === "knoll" && (
          <li>
            With a palette matched by color, each color gets a mix of {levels}{" "}
            palette colors that averages to it, sorted dark to light; the rank
            at each pixel picks one of them.
          </li>
        )}
        {mix === "yliluoma" && (
          <li>
            With a palette matched by color, each color gets the two palette
            colors and the share of the second (out of {levels}) that mix
            closest to it; a pixel shows the second color when its rank is below
            the share.
          </li>
        )}
      </ul>
    </div>
  );
}

/** One cell of the default screen at 0°, ranked by the engine itself. */
function ScreenDiagram({ lines }: { lines: boolean }) {
  const { size, shape } = DEFAULT_SETTINGS.screen;
  const threshold = screenThreshold(
    { size, angle: 0 },
    lines ? "line" : shape,
    false,
  );
  const values = Array.from({ length: size * size }, (_, p) =>
    threshold(p % size, Math.floor(p / size)),
  );
  // Rank = pixels that turn white before this one; ties share a rank.
  const ranks = Uint16Array.from(values, (v) =>
    values.reduce((count, other) => count + (other < v ? 1 : 0), 0),
  );

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-8">
      <MatrixTable
        matrix={{ size, ranks }}
        shown={size}
        caption={`Threshold ranks of one ${size}×${size} ${
          lines ? "line" : "dot"
        } cell at 0°`}
      />
      <ul className="text-paper-dim flex max-w-prose list-disc flex-col gap-2 pl-5 leading-relaxed">
        {lines ? (
          <li>
            The image is crossed by parallel lines {size} pixels apart; each
            line thickens from its middle as the image gets darker, one row of
            pixels at a time.
          </li>
        ) : (
          <li>
            The image is covered by a grid of {size}×{size} pixel cells, each
            holding one dot that grows from its center as the image gets darker.
            The round dot becomes a checkerboard at 50% gray, then round holes.
          </li>
        )}
        <li>
          A pixel turns white when its brightness exceeds the threshold at its
          position; the thresholds rank pixels by their distance to the{" "}
          {lines ? "line" : "dot"} center. Ranking pixels as they actually fall
          on the grid keeps every gray level exact.
        </li>
        <li>
          In the editor, set the {lines ? "line spacing" : "screen size"} (
          {SCREEN_LIMITS.size.min}–{SCREEN_LIMITS.size.max} px) and the angle
          {lines
            ? "; displacement lifts the lines where the image is bright, and wave ripples them along their length"
            : ", and pick round, square or diamond dots"}
          . With dots lighter than the background, the{" "}
          {lines ? "lines" : "dots"} mark the light areas instead.
        </li>
      </ul>
    </div>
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
    <table className="border-line shrink-0 border-collapse border">
      <caption className="sr-only">{caption}</caption>
      <tbody>
        {Array.from({ length: shown }, (_, y) => (
          <tr key={y}>
            {Array.from({ length: shown }, (_, x) => {
              const rank = matrix.ranks[y * matrix.size + x];
              const t = (rank + 0.5) / levels;
              return (
                <td
                  key={x}
                  className="text-readout size-10 text-center"
                  // Heat stays in the dark range so paper text keeps ≥ 5:1.
                  // --paper as plain rgb(), so axe can measure the contrast.
                  style={{
                    background: `rgb(207 230 255 / ${(0.04 + t * 0.32).toFixed(3)})`,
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

  if (method.kind === "screen" && method.lines) {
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
      "  s = spot(a, b)  # round, square or diamond",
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
  return (
    <figure className="flex max-w-full flex-col gap-2">
      <figcaption className="text-caps text-paper-dim">Pseudocode</figcaption>
      <pre
        // Long lines scroll on phones; focusable so keyboards can too.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="border-line bg-ink-sunken text-paper focus-visible:ring-safelight overflow-x-auto border p-4 text-xs leading-relaxed focus-visible:ring-2 focus-visible:outline-none sm:text-sm"
      >
        <code>{pseudocode(algorithm)}</code>
      </pre>
    </figure>
  );
}
