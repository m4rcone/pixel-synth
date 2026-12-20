import { Fragment, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { focusRing, textLink } from "@/components/ui/link-styles";
import {
  formatMm,
  MIN_DOT_MM,
  MIN_PRINT_DPI,
  pixelMm,
  PRINT_DPI_TARGETS,
  PRINT_UNITS,
  defaultPrintFactor,
  printFactors,
  printHeight,
  screenLpi,
} from "@/lib/editor/print";
import { MISREGISTER_LIMITS } from "@/lib/editor/settings";
import {
  DOTS_FIGURE,
  figureLink,
  figureSettings,
  KNOCKOUT_FIGURE,
  MISREGISTER_FIGURE,
  PLATES_FIGURE,
  PLATES_SHEET,
  POSTER_FIGURE,
  POSTER_PRINT,
  posterPlates,
  SHAPES_FIGURE,
  TILE_FIGURE,
  type HomeFigure,
} from "@/lib/home-figures";
import { getPalettePreset } from "@/lib/palettes";
import { cn } from "@/lib/utils";
import { getWorkGuide } from "@/lib/work-guides";
import { getWork } from "@/lib/works";

/** The mat a figure sits on: the same shape in every card. */
const mat =
  "@container-size flex aspect-3/2 items-center justify-center overflow-hidden";

/** How far past the mat a picture may reach for a whole scale: it is cropped. */
const CROP = 1.06;

/**
 * Inline variables of the crisp-fit utility for a picture of `size`: whole
 * scales up to `enlarge`, in `share` of the mat (less than 1 leaves room
 * around it, more lets the mat crop it).
 */
function crispFit(
  size: { width: number; height: number },
  enlarge = 1,
  share = 1,
) {
  return {
    "--crisp-width": `${size.width}px`,
    "--crisp-ratio": size.width / size.height,
    "--crisp-max": `${size.width * enlarge}px`,
    "--crisp-slack": share,
  } as CSSProperties;
}

/** Millimeters between the poster ruler's ticks, and between its labels. */
const RULER_TICK = 10;
const RULER_LABEL = 50;
const rulerLabels = Array.from(
  { length: Math.floor(POSTER_PRINT.width / RULER_LABEL) + 1 },
  (_, index) => index * RULER_LABEL,
);

const title = (figure: HomeFigure) =>
  getWork(figure.work)?.title ?? figure.work;

/** A figure's work, with its credit: how its picture's description starts. */
const credit = (figure: HomeFigure) =>
  `${title(figure)}, ${getWorkGuide(figure.work)?.by}`;

const list = (items: readonly (string | number)[], last = "and") =>
  `${items.slice(0, -1).join(", ")} ${last} ${items.at(-1)}`;

const plates = posterPlates();
const inks = plates.plates.map((plate) => plate.name);

// The poster at its printed width, in the editor's own numbers.
const posterDot = pixelMm(POSTER_FIGURE.width, POSTER_PRINT);
const posterLpi = screenLpi(
  POSTER_FIGURE.width,
  POSTER_PRINT,
  figureSettings(POSTER_FIGURE).screen.size,
);
const posterFactors = printFactors(POSTER_FIGURE, POSTER_PRINT);
const posterSuggested = defaultPrintFactor(posterFactors);

type Row = [term: string, text: ReactNode];

/** A caption's link to its figure in the editor, named by its work. */
function OpenInEditor({ figure }: { figure: HomeFigure }) {
  return (
    <Link href={figureLink(figure)} className={textLink}>
      open it in the editor
      <span className="sr-only">: {title(figure)}</span>
    </Link>
  );
}

/** A name in a file: mono, never broken mid-word by the browser's choice. */
function File({ children }: { children: string }) {
  return (
    <span className="text-fg font-mono text-xs break-all">{children}</span>
  );
}

const CARDS: {
  id: string;
  title: string;
  lead: string;
  figure: ReactNode;
  caption: ReactNode;
  rows: Row[];
}[] = [
  {
    id: "plates",
    title: "One file per ink.",
    lead: "Any look splits into plates: the four process inks, every color of a palette, or each tone of a 1-bit look.",
    figure: (
      <div className={cn(mat, "bg-well")}>
        <Image
          src={PLATES_FIGURE.src}
          alt={`${credit(PLATES_FIGURE)}, as the four plates of a CMYK halftone: ${list(inks.map((ink) => ink.toLowerCase()))}, each in its ink on white`}
          width={PLATES_FIGURE.width * PLATES_SHEET.columns}
          height={PLATES_FIGURE.height * PLATES_SHEET.rows}
          unoptimized
          className="crisp-fit"
          style={crispFit(
            {
              width: PLATES_FIGURE.width * PLATES_SHEET.columns,
              height: PLATES_FIGURE.height * PLATES_SHEET.rows,
            },
            1,
            CROP,
          )}
        />
      </div>
    ),
    caption: `${title(PLATES_FIGURE)} · ${inks.join(" · ")}`,
    rows: [
      ["Where", "Export, then Plates."],
      [
        "You choose",
        "Black plates, the film positives and masters a press takes, or each plate in its ink’s own color. PNG or SVG.",
      ],
      [
        "In the ZIP",
        <>
          The image the plates print, to proof against, then a plate per ink,
          numbered in printing order and named by its color, like{" "}
          <File>{plates.plates[0].file}</File>. All the same size, in register.
        </>,
      ],
      [
        "For",
        "Screen printing, risograph and any press that lays down one ink at a time.",
      ],
    ],
  },
  {
    id: "vectors",
    title: "Dots as vectors.",
    lead: "Save an SVG and a halftone’s dots stop being pixels: each one is an outline, sharp at any size.",
    figure: (
      <div className={cn(mat, "bg-well")}>
        {/* The same detail twice, one over the other: the PNG's pixels on
            the left, the SVG's outlines on the right. */}
        <div className="relative">
          <Image
            src={DOTS_FIGURE.src}
            alt={`A detail of ${credit(DOTS_FIGURE)}, in a CMYK halftone, as a PNG holds it: every dot a staircase of square pixels`}
            width={DOTS_FIGURE.width}
            height={DOTS_FIGURE.height}
            unoptimized
            className="crisp-fit pixelated block"
            style={crispFit(DOTS_FIGURE, DOTS_FIGURE.enlarge)}
          />
          <div
            className="absolute inset-0"
            style={{ clipPath: "inset(0 0 0 50%)" }}
          >
            <Image
              src={DOTS_FIGURE.svg}
              alt="The same detail as the SVG export draws it: every dot a smooth outline, the four inks overlapping"
              width={DOTS_FIGURE.width}
              height={DOTS_FIGURE.height}
              unoptimized
              // A vector: drawn at the size shown, never as enlarged pixels.
              className="image-smooth absolute inset-0 size-full"
            />
          </div>
          <span
            aria-hidden="true"
            className="bg-surface absolute inset-y-0 left-1/2 w-px"
          />
          <span
            aria-hidden="true"
            className="text-readout bg-surface text-fg absolute top-3 left-3 h-6 rounded-full px-2.5 leading-6"
          >
            PNG
          </span>
          <span
            aria-hidden="true"
            className="text-readout bg-surface text-fg absolute top-3 right-3 h-6 rounded-full px-2.5 leading-6"
          >
            SVG
          </span>
        </div>
      </div>
    ),
    caption: `${title(DOTS_FIGURE)} · a detail, enlarged · pixels and outlines`,
    rows: [
      ["Where", "Export, then SVG."],
      [
        "It draws",
        "Halftone, Line Screen and Cross-Hatch as smooth outlines, traced from the image’s tones: in 1-bit with one dot color, in CMYK and in RGB. Anything else as the outline of its pixels.",
      ],
      [
        "In the file",
        "A layer per ink, in printing order, named by its color. CMYK inks multiply as they do on paper. With a print size, the file opens at that size.",
      ],
      [
        "For",
        "Large formats, vinyl and laser cutters, and moving dots by hand in a vector editor.",
      ],
    ],
  },
  {
    id: "size",
    title: "A size in millimeters.",
    lead: "Give the image a printed width and PNGs, plates and SVGs carry it: layout, RIP and laser software open them at that size.",
    figure: (
      <div className="bg-well relative aspect-3/2 overflow-hidden">
        {/* The box the picture fits in leaves the ruler's height free
            above it, so the two are never cropped. */}
        <div className="@container-size absolute inset-x-0 top-9 bottom-0 flex items-center justify-center">
          <div className="relative">
            {/* As wide as the picture: the ruler measures it. */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-full flex flex-col gap-1 pb-1.5"
            >
              {/* Each label starts at its tick, as on a steel rule. */}
              <div className="text-readout text-fg-muted relative h-4">
                {rulerLabels.map((mm, index) => (
                  <span
                    key={mm}
                    className="absolute top-0"
                    style={{ left: `${(mm / POSTER_PRINT.width) * 100}%` }}
                  >
                    {mm}
                    {index === rulerLabels.length - 1 &&
                      ` ${POSTER_PRINT.unit}`}
                  </span>
                ))}
              </div>
              <div
                className="ruler-x h-1.5"
                style={
                  {
                    "--ticks": POSTER_PRINT.width / RULER_TICK,
                  } as CSSProperties
                }
              />
            </div>
            <Image
              src={POSTER_FIGURE.src}
              alt={`${credit(POSTER_FIGURE)}, in a CMYK halftone, under a ruler: ${POSTER_PRINT.width} ${POSTER_PRINT.unit} wide`}
              width={POSTER_FIGURE.width}
              height={POSTER_FIGURE.height}
              unoptimized
              className="crisp-fit block"
              style={crispFit(POSTER_FIGURE, 1, 0.96)}
            />
          </div>
        </div>
      </div>
    ),
    caption: (
      <>
        <span className="block">
          {POSTER_PRINT.width} × {printHeight(POSTER_FIGURE, POSTER_PRINT)}{" "}
          {POSTER_PRINT.unit} · one pixel is {formatMm(posterDot)} ·{" "}
          {Number(posterLpi.toFixed(1))} LPI
        </span>
        <span className="mt-2 block">
          {/* A line may break between two factors, never inside one. */}
          {posterFactors.map(({ factor, dpi }, index) => (
            <Fragment key={factor}>
              {index > 0 && " · "}
              <span className="whitespace-nowrap">
                ×{factor} {Math.round(dpi)} DPI
                {factor === posterSuggested && " (suggested)"}
              </span>
            </Fragment>
          ))}
        </span>
      </>
    ),
    rows: [
      [
        "Where",
        `Resolution, then Print size: a width in ${list(PRINT_UNITS, "or")}.`,
      ],
      [
        "You read",
        "The printed height, the size of one pixel and, with a halftone, the screen’s ruling in LPI: the number a print shop asks for.",
      ],
      [
        "On export",
        `Whole enlargements that reach ${list(PRINT_DPI_TARGETS)} DPI, so every pixel stays a crisp block.`,
      ],
      [
        "It warns",
        `When marks come out under ${formatMm(MIN_DOT_MM)}, too fine for film, mesh or a transfer to hold, and when a file falls under ${MIN_PRINT_DPI} DPI.`,
      ],
    ],
  },
  {
    id: "knockout",
    title: "Knock out the shirt’s color.",
    lead: "A black shirt needs no black ink. Pick the color to leave out, and where it fades into the others the cut thins out into dots.",
    figure: (
      <div className={cn(mat, "bg-checker")}>
        <Image
          src={KNOCKOUT_FIGURE.src}
          alt={`The Earth from ${credit(KNOCKOUT_FIGURE)}, dithered to the ${getPalettePreset("nes")?.name} palette with the black of space knocked out: its dark edge thins into dots over a checkerboard`}
          width={KNOCKOUT_FIGURE.width}
          height={KNOCKOUT_FIGURE.height}
          unoptimized
          className="crisp-fit pixelated"
          style={crispFit(KNOCKOUT_FIGURE, KNOCKOUT_FIGURE.enlarge, CROP)}
        />
      </div>
    ),
    caption: (
      <>
        {title(KNOCKOUT_FIGURE)} · black knocked out ·{" "}
        <OpenInEditor figure={KNOCKOUT_FIGURE} />
      </>
    ),
    rows: [
      ["Where", "Color, then Knock out a color."],
      [
        "You set",
        "The color, how close a color has to be to go altogether (Tolerance) and how far the cut fades (Feather).",
      ],
      [
        "In the file",
        "Transparent pixels where the color was, and no soft edges: only dots. Plates and SVGs leave the same area out.",
      ],
      ["For", "DTF film, and prints on colored shirts, bags or paper."],
    ],
  },
];

const DETAILS: {
  id: string;
  title: string;
  text: string;
  figure: ReactNode;
  caption: ReactNode;
}[] = [
  {
    id: "shapes",
    title: "Five dot shapes.",
    text: "Halftone draws round, ellipse, square, diamond or cross dots, with the screen’s size and angle yours to set. Line Screen and Cross-Hatch draw lines instead.",
    figure: (
      <div className={cn(mat, "bg-well")}>
        <Image
          src={SHAPES_FIGURE.src}
          alt={`A ramp from light to dark through a halftone screen in each dot shape, side by side: ${list(SHAPES_FIGURE.shapes.map((shape) => shape.name.toLowerCase()))}`}
          width={SHAPES_FIGURE.width}
          height={SHAPES_FIGURE.height}
          unoptimized
          className="crisp-fit"
          style={crispFit(SHAPES_FIGURE)}
        />
      </div>
    ),
    caption: SHAPES_FIGURE.shapes.map((shape) => shape.name).join(" · "),
  },
  {
    id: "misregistration",
    title: "Out of register, on purpose.",
    text: `Misregistration prints each ink up to ${MISREGISTER_LIMITS.max} px off its place, each in a direction of its own, the way plates land on a risograph. Plates and SVGs stay in register: the press adds its own.`,
    figure: (
      <div className={cn(mat, "bg-well")}>
        <Image
          src={MISREGISTER_FIGURE.src}
          alt={`${credit(MISREGISTER_FIGURE)}, in a halftone of the ${getPalettePreset("riso")?.name} palette, each ink ${figureSettings(MISREGISTER_FIGURE).misregister} pixels out of register: slivers of paper and darker overlaps along the edges`}
          width={MISREGISTER_FIGURE.width}
          height={MISREGISTER_FIGURE.height}
          unoptimized
          className="crisp-fit"
          style={crispFit(MISREGISTER_FIGURE)}
        />
      </div>
    ),
    caption: (
      <>
        {title(MISREGISTER_FIGURE)} ·{" "}
        {figureSettings(MISREGISTER_FIGURE).misregister} px off ·{" "}
        <OpenInEditor figure={MISREGISTER_FIGURE} />
      </>
    ),
  },
  {
    id: "tile",
    title: "A tile with no seam.",
    text: "Seamless tile makes the result repeat side by side, for fabric, wrapping paper or a background. Repeat suits an image whose edges already meet; Mirror works on any.",
    figure: (
      // The tile itself, repeated by the browser at its own size: what the
      // file does on fabric.
      <div
        role="img"
        aria-label={`A square of ${credit(TILE_FIGURE)}, dithered and mirrored into a tile of ${TILE_FIGURE.width} by ${TILE_FIGURE.height} pixels, repeated across the frame without a seam`}
        className="pixelated aspect-3/2"
        style={{
          backgroundImage: `url(${TILE_FIGURE.src})`,
          backgroundSize: `${TILE_FIGURE.width}px ${TILE_FIGURE.height}px`,
          backgroundPosition: "center",
        }}
      />
    ),
    caption: (
      <>
        {title(TILE_FIGURE)} · mirrored · <OpenInEditor figure={TILE_FIGURE} />
      </>
    ),
  },
];

/**
 * The print chapter: four ways out to a press, each with what to set and
 * what comes out in the file behind "How it works", then three details of
 * a printed look.
 */
export function PrintChapter() {
  return (
    <>
      {/* Side by side, two cards share rows: their figures, titles, leads
          and disclosures line up whatever each one's length. The cards take
          the rows' gap as it is, so a pair is parted from the next by the
          margin under its disclosures, taken back after the last. */}
      <div className="-mb-11 grid gap-x-8 gap-y-5 lg:grid-cols-2">
        {CARDS.map((card) => (
          <article
            key={card.id}
            aria-labelledby={`print-${card.id}`}
            data-reveal
            data-reveal-group="print"
            className="row-span-4 grid min-w-0 grid-rows-subgrid"
          >
            <figure className="flex flex-col gap-3">
              {card.figure}
              <figcaption className="text-readout text-fg-muted">
                {card.caption}
              </figcaption>
            </figure>
            <h3 id={`print-${card.id}`} className="font-display text-heading">
              {card.title}
            </h3>
            <p className="text-fg-muted max-w-xl leading-relaxed">
              {card.lead}
            </p>
            <details className="group border-line mb-11 self-start border-y">
              <summary
                className={`flex cursor-pointer list-none items-center justify-between gap-6 py-3.5 text-sm font-medium ${focusRing}`}
              >
                <span>
                  How it works
                  <span className="sr-only">: {card.title}</span>
                </span>
                {/* A plus that loses its upright when open. */}
                <span aria-hidden="true" className="relative size-3.5 shrink-0">
                  <span className="bg-fg absolute inset-x-0 top-1/2 h-px -translate-y-1/2" />
                  <span className="bg-fg absolute inset-y-0 left-1/2 w-px -translate-x-1/2 group-open:hidden" />
                </span>
              </summary>
              <dl className="flex flex-col gap-3 pb-5">
                {card.rows.map(([term, text]) => (
                  <div
                    key={term}
                    className="grid gap-x-6 gap-y-0.5 sm:grid-cols-4 sm:items-baseline"
                  >
                    <dt className="text-eyebrow text-fg-muted">{term}</dt>
                    <dd className="text-fg-muted text-sm leading-relaxed sm:col-span-3">
                      {text}
                    </dd>
                  </div>
                ))}
              </dl>
            </details>
          </article>
        ))}
      </div>

      <ul className="border-line mt-16 -mb-8 grid gap-x-8 gap-y-4 border-t pt-12 md:grid-cols-2 lg:mt-20 lg:grid-cols-3 lg:pt-16">
        {DETAILS.map((detail) => (
          <li
            key={detail.id}
            data-reveal
            data-reveal-group="print-details"
            className="row-span-2 grid min-w-0 grid-rows-subgrid"
          >
            <figure className="flex flex-col gap-3">
              {detail.figure}
              <figcaption className="text-readout text-fg-muted">
                {detail.caption}
              </figcaption>
            </figure>
            <div className="mb-8 flex flex-col gap-2">
              <h3 className="text-label">{detail.title}</h3>
              <p className="text-fg-muted text-sm leading-relaxed">
                {detail.text}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
