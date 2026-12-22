import Link from "next/link";
import { CrispPicture } from "@/components/crisp-picture";
import { DitherBand } from "@/components/dither-band";
import { Button } from "@/components/ui/button";
import { textLink } from "@/components/ui/link-styles";
import { MIN_DOT_MM, PRINT_DPI_TARGETS } from "@/lib/editor/print";
import {
  figureHref,
  figureWork,
  PRINT,
  PRINT_DOTS,
  printFiles,
  printPlate,
} from "@/lib/figures";
import { pictureUrl } from "@/lib/picture-url";

const { width, height } = PRINT;

/** "150, 300, 600 or 1200". */
const DPIS = `${PRINT_DPI_TARGETS.slice(0, -1).join(", ")} or ${PRINT_DPI_TARGETS.at(-1)}`;

/**
 * The home on paper: a print, the plates it separates into under the names
 * the export gives them, its dots as outlines, and the sizes files carry.
 */
export function PrintSlab() {
  const files = printFiles();
  const work = figureWork(PRINT);
  return (
    <>
      <DitherBand from="bg-paper" to="bg-ink" />
      <section
        aria-labelledby="print-title"
        className="inverse px-page grid gap-x-6 gap-y-12 py-16 lg:grid-cols-12 lg:gap-y-16 lg:py-24"
      >
        <CrispPicture
          src={PRINT.src}
          width={width}
          height={height}
          alt={`${work.title}, from the gallery, in cyan, magenta, yellow and black halftone dots`}
          className="aspect-square bg-transparent lg:col-span-6"
        />
        <div className="flex flex-col gap-6 lg:col-span-5 lg:col-start-8 lg:self-end">
          <h2 id="print-title" className="font-display text-title text-balance">
            One file per ink
          </h2>
          <p className="text-body text-fg-muted">
            Screen printing and risograph need the inks apart. Export as Plates
            and the editor saves a ZIP with a file for each, all the same size
            and in register, plus the picture they make together. The files are
            PNG or SVG, black for film or each in the color of its ink.
          </p>
          <p className="text-body text-fg-muted">
            It works in every color mode. CMYK gives four plates, 1-bit up to
            three, and a palette one for each color, with the lightest left to
            the paper.
          </p>
          <Button asChild variant="outline" size="lg" className="self-start">
            <Link href={figureHref(PRINT)}>Open this print in the editor</Link>
          </Button>
        </div>

        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 lg:col-span-12 lg:grid-cols-4 lg:gap-x-6">
          {files.plates.map(({ name, file }) => (
            <li key={name} className="flex min-w-0 flex-col gap-3">
              <CrispPicture
                src={printPlate(name)}
                width={width}
                height={height}
                alt={`Its ${name.toLowerCase()} plate`}
                className="aspect-square bg-transparent"
              />
              <p className="text-hint text-fg-muted wrap-anywhere">{file}</p>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-5 lg:col-span-6">
          <div className="grid grid-cols-2 gap-4 lg:gap-6">
            <CrispPicture
              src={PRINT_DOTS.src}
              width={PRINT_DOTS.width}
              height={PRINT_DOTS.height}
              alt="A detail of the print as a PNG: dots built of square pixels"
              className="aspect-square bg-transparent"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pictureUrl(PRINT_DOTS.svg)}
              alt="The same detail as an SVG: dots with smooth outlines"
              width={PRINT_DOTS.width}
              height={PRINT_DOTS.height}
              loading="lazy"
              className="aspect-square w-full"
            />
          </div>
          <div>
            <h3 className="font-display text-heading">Dots with real edges</h3>
            <p className="text-fg-muted mt-2 max-w-lg leading-relaxed">
              A PNG draws its dots with square pixels. Saved as SVG, a halftone
              in one ink, CMYK or RGB gets smooth outlines instead, with a layer
              per ink. They stay sharp at any size, on a poster or under a
              plotter.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-5 lg:col-span-5 lg:col-start-8">
          <h3 className="font-display text-heading">A width in millimeters</h3>
          <p className="text-fg-muted leading-relaxed">
            Set the width it will print at, in millimeters, centimeters or
            inches, and the PNGs, plates and SVGs all carry it. Export then
            offers the enlargements that reach {DPIS} DPI. If a pixel comes out
            under {MIN_DOT_MM} mm, too fine to hold on film or mesh, the panel
            says so.
          </p>
          <p className="text-fg-muted leading-relaxed">
            Printing on a riso? Start from the{" "}
            <Link href="/palettes/riso" className={textLink}>
              Riso palette
            </Link>
            : fluorescent pink, blue and black, in the hex codes printers use
            for those inks.
          </p>
        </div>
      </section>
      <DitherBand from="bg-ink" to="bg-paper" />
    </>
  );
}
