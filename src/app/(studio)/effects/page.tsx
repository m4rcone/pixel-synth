import type { Metadata } from "next";
import Link from "next/link";
import { CrispPicture } from "@/components/crisp-picture";
import { Loop } from "@/components/loop";
import { PageDrop } from "@/components/open-image";
import { SiteFooter } from "@/components/site-footer";
import { StructuredData } from "@/components/structured-data";
import { focusRing } from "@/components/ui/link-styles";
import { getEffectGuide } from "@/lib/effect-guides";
import { effectHref, EFFECTS, type EffectId } from "@/lib/effects";
import {
  EFFECT_FIGURES,
  figureSettings,
  figureWork,
  type EffectFigureId,
} from "@/lib/figures";
import { recipeCaption } from "@/lib/recipe";
import {
  absoluteUrl,
  breadcrumbStructuredData,
  pageMetadata,
  siteConfig,
} from "@/lib/site";
import { cn } from "@/lib/utils";
import { getWorkGuide, workAlt } from "@/lib/work-guides";
import { getWork, workResult } from "@/lib/works";

const description =
  "Eight effects for photos and GIFs, each with settings to start from: halftone, risograph, CMYK, 1-bit, pixel art, ASCII art, engraving and dithered GIF.";

export const metadata: Metadata = pageMetadata({
  title: "Photo Effects: Halftone, Riso, ASCII, Pixel Art",
  description,
  path: "/effects",
});

const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Effects | ${siteConfig.name}`,
    url: absoluteUrl("/effects"),
    description,
    inLanguage: "en",
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: EFFECTS.length,
      itemListElement: EFFECTS.map(({ id, name }, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(effectHref(id)),
        name,
        description: getEffectGuide(id).description,
        image: absoluteUrl(
          workResult(getWork(getEffectGuide(id).cover.work)!).still,
        ),
      })),
    },
  },
  breadcrumbStructuredData([{ name: "Effects", path: "/effects" }]),
];

/** The GIFs beside the last effect, which has no still figures. */
const GIFS = ["mercury", "turntable", "carousel"];

const cell = "aspect-4/5";

export default function EffectsPage() {
  return (
    <>
      <StructuredData data={structuredData} />
      <PageDrop />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative focus:outline-hidden"
      >
        <header className="mx-auto flex max-w-400 flex-col gap-6 px-(--gutter) pt-12 pb-12 md:pt-16 lg:pt-20 lg:pb-16">
          <h1
            tabIndex={-1}
            className="font-display text-display max-w-4xl text-balance focus:outline-hidden"
          >
            Halftone, riso, ASCII and five more effects
          </h1>
          <p className="text-body text-fg-muted max-w-xl">
            Each has a page with settings to start from, the controls behind
            them and the files it saves. Any of them opens in the editor on an
            image of yours.
          </p>
        </header>
        <ul className="mx-auto max-w-400">
          {EFFECTS.map(({ id, name }, index) => (
            <li
              key={id}
              className="group relative grid grid-cols-2 md:grid-cols-4"
            >
              <div
                className={cn(
                  cell,
                  "border-line flex flex-col gap-2 border-t p-4 md:pl-(--gutter) lg:gap-3 lg:pt-8",
                )}
              >
                <h2 className="font-display text-heading lg:text-title text-balance">
                  <Link
                    href={effectHref(id)}
                    className={cn(
                      "group-hover:underline group-hover:underline-offset-4 after:absolute after:inset-0 after:z-1 lg:group-hover:underline-offset-8",
                      focusRing,
                    )}
                  >
                    {name}
                  </Link>
                </h2>
                <p className="text-fg-muted lg:text-cta text-sm leading-relaxed">
                  {getEffectGuide(id).line}
                </p>
              </div>
              <Looks effect={id} eager={index === 0} />
            </li>
          ))}
        </ul>
      </main>
      <SiteFooter />
    </>
  );
}

/** Three pictures made with an effect: its page's own. */
function Looks({ effect, eager }: { effect: EffectId; eager: boolean }) {
  const { recipes } = getEffectGuide(effect);
  if (recipes.length === 0) {
    return GIFS.map((slug) => {
      const work = getWork(slug)!;
      const { src, still, width, height } = workResult(work);
      return (
        <Loop
          key={slug}
          src={src}
          still={still}
          width={width}
          height={height}
          alt={workAlt(work)}
          className={cell}
        />
      );
    });
  }
  return recipes.map(({ figure }) => (
    <Look key={figure} id={figure} eager={eager} />
  ));
}

function Look({ id, eager }: { id: EffectFigureId; eager: boolean }) {
  const figure = EFFECT_FIGURES[id];
  const { shows } = getWorkGuide(figureWork(figure).slug)!;
  return (
    <CrispPicture
      src={figure.src}
      width={figure.width}
      height={figure.height}
      alt={`${shows}: ${recipeCaption(figureSettings(figure))}`}
      fine
      eager={eager}
      className={cell}
    />
  );
}
