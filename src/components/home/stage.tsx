"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { RotateCcw } from "lucide-react";
import { LocaleLink } from "@/components/locale-link";
import { OpenImage, PageDrop } from "@/components/open-image";
import { focusRing, textLink } from "@/components/ui/link-styles";
import type { HomeTexts } from "@/i18n/en/home";
import { useLocale, useSiteTexts } from "@/i18n/texts";
import { paletteStripes } from "@/lib/palettes";
import { pictureLoaded, pictureUrl } from "@/lib/picture-url";
import {
  isStart,
  STAGE_LOOKS,
  STAGE_PHOTO,
  stageLook,
  stageStart,
  type StageControl,
  type StageLook,
  type StageLookId,
  type StageSlider,
  type StageValues,
} from "@/lib/stage";
import type { Stage as Engine, StageLinks } from "@/lib/stage-engine";
import { cn } from "@/lib/utils";

/** What the stage says: the page writes it, in its language. */
export type StageTexts = HomeTexts["stage"] & {
  /** The controls, by their names in the editor, and their way back. */
  controls: Record<StageControl, { label: string; reset: string }>;
  yourText: string;
  palette: string;
};

/** A look on the stage: as it starts, or as the engine drew it. */
type Layer = {
  key: number;
  id: StageLookId;
  drawn: ImageBitmap | null;
  /** Redrawn where it stands: it doesn't come in again. */
  still?: boolean;
};

type Tools = {
  engine: Engine;
  linksTo: (look: StageLook, values: StageValues) => StageLinks;
};

/**
 * The home's first screen: one picture and five ways to draw it, with the
 * headline itself as the switch between them, and two of the editor's
 * controls for each. The looks are pictures already; the editor's engine
 * loads with the first touch of a control and draws the rest. An image of
 * the visitor's own opens in the look on the stage; `links` are each look's
 * as it starts.
 */
export function Stage({
  texts: t,
  links,
  colors,
  children,
}: {
  texts: StageTexts;
  links: Record<StageLookId, StageLinks>;
  /** The colors of the palettes on offer, by id. */
  colors: Record<string, readonly string[]>;
  /** What this is, under the way in. */
  children: ReactNode;
}) {
  const locale = useLocale();
  const [id, setId] = useState<StageLookId>(STAGE_LOOKS[0].id);
  const [values, setValues] = useState(
    () =>
      Object.fromEntries(
        STAGE_LOOKS.map((look) => [look.id, stageStart(look)]),
      ) as Record<StageLookId, StageValues>,
  );
  // The last layer is the one shown; the one under it, what it replaces.
  const [layers, setLayers] = useState<Layer[]>([
    { key: 0, id: STAGE_LOOKS[0].id, drawn: null },
  ]);
  const [tools, setTools] = useState<Tools | null>(null);
  const [failed, setFailed] = useState(false);
  const loading = useRef<Promise<Tools> | null>(null);
  const turn = useRef(0);

  const look = STAGE_LOOKS.find((candidate) => candidate.id === id)!;
  const current = values[id];
  const { scene, own } =
    isStart(look, current) || !tools ? links[id] : tools.linksTo(look, current);

  // Each canvas has its own copy of what it shows: the bitmap a newer one
  // replaces can go.
  const { drawn } = layers.at(-1)!;
  const replaced = useRef(drawn);
  useEffect(() => {
    if (replaced.current !== drawn) replaced.current?.close();
    replaced.current = drawn;
  }, [drawn]);

  // The engine's worker leaves with the page.
  useEffect(
    () => () => {
      loading.current?.then(
        ({ engine }) => engine.stop(),
        () => {},
      );
      loading.current = null;
    },
    [],
  );

  /** The engine, loaded once, with the first control reached for. */
  const wake = useCallback(() => {
    loading.current ??= import("@/lib/stage-engine")
      .then(async ({ startStage, stageLinks }) => {
        const loaded = { engine: await startStage(), linksTo: stageLinks };
        setTools(loaded);
        return loaded;
      })
      .catch((error) => {
        // Lost on the way here: the next change of a control asks again.
        loading.current = null;
        throw error;
      });
    return loading.current;
  }, []);

  /** Loads it ahead of the change; what fails then is told by the change. */
  const warm = useCallback(() => void wake().catch(() => {}), [wake]);

  /** Puts a layer on the stage: over the one shown, or in its place. */
  function show(next: StageLookId, bitmap: ImageBitmap | null) {
    setFailed(false);
    setLayers((shown) => {
      const top = shown.at(-1)!;
      return top.id === next
        ? [{ ...top, drawn: bitmap, still: true }]
        : [top, { key: top.key + 1, id: next, drawn: bitmap }];
    });
  }

  async function draw(of: StageLook, next: StageValues) {
    const mine = ++turn.current;
    if (isStart(of, next)) {
      // The look before it stays until then, not the bare photograph.
      await pictureLoaded(stageLook(of.id).src);
      if (mine === turn.current) show(of.id, null);
      return;
    }
    try {
      const { engine } = await wake();
      if (mine !== turn.current) return;
      const { bitmap } = await engine.render(of, next);
      if (mine === turn.current) show(of.id, bitmap);
      else bitmap.close();
    } catch (error) {
      // A render a newer one replaced is no failure.
      if (mine !== turn.current) return;
      console.error(error);
      setFailed(true);
    }
  }

  function pick(next: StageLook) {
    setId(next.id);
    void draw(next, values[next.id]);
  }

  function change(patch: Partial<StageValues>) {
    const next = { ...current, ...patch };
    setValues({ ...values, [id]: next });
    void draw(look, next);
  }

  return (
    <section aria-labelledby="stage-title">
      <PageDrop href={own} />
      <div className="bg-well h-stage stage-pin overflow-hidden">
        {/* What the first look is drawn from. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={pictureUrl(STAGE_PHOTO.src)}
          alt=""
          width={STAGE_PHOTO.width}
          height={STAGE_PHOTO.height}
          fetchPriority="high"
          className="stage-picture image-smooth"
        />
        {layers.map((layer, index) => (
          <StageLayer
            key={layer.key}
            layer={layer}
            texts={t}
            // Under the one coming in, until it has.
            hidden={index < layers.length - 1}
            onIn={() =>
              setLayers((shown) => shown.filter(({ key }) => key >= layer.key))
            }
          />
        ))}
      </div>

      <div className="px-page stage-under pt-6 pb-12 md:pt-7 lg:pb-16">
        <h1
          id="stage-title"
          tabIndex={-1}
          className="text-heading focus:outline-hidden"
        >
          <span className="sr-only">{t.headline}</span>
          <span aria-hidden="true">{t.opening}</span>
        </h1>
        <fieldset className="mt-2 md:mt-3">
          <legend className="sr-only">{t.look}</legend>
          <div className="font-display text-stage stage-words flex flex-wrap gap-y-1">
            {STAGE_LOOKS.map((option) => (
              <label key={option.id} className="cursor-pointer">
                <input
                  type="radio"
                  name="stage-look"
                  value={option.id}
                  checked={option.id === id}
                  onChange={() => pick(option)}
                  className="peer sr-only"
                />
                <span className="stage-word text-fg-subtle peer-not-checked:hover:text-fg peer-checked:bg-primary peer-checked:text-on-primary peer-focus-visible:outline-focus block rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
                  {t.names[option.id]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-6 grid gap-x-16 gap-y-9 md:mt-8 lg:grid-cols-12">
          <div
            className="flex flex-col gap-5 lg:col-span-7"
            onPointerEnter={warm}
          >
            <p className="text-fg-muted text-sm">
              {failed ? t.failed : t.lines[id]}{" "}
              <LocaleLink locale={locale} href={scene} className={textLink}>
                {t.openLook}
              </LocaleLink>
            </p>
            <div className="grid max-w-xl gap-x-8 gap-y-4 sm:grid-cols-2">
              {look.sliders.map((slider) => (
                <StageRange
                  key={`${id} ${slider.key}`}
                  slider={slider}
                  texts={t.controls[slider.key]}
                  value={current.sliders[slider.key]}
                  onReach={warm}
                  onChange={(value) =>
                    change({
                      sliders: { ...current.sliders, [slider.key]: value },
                    })
                  }
                />
              ))}
              {look.text && (
                <StageText
                  label={t.yourText}
                  placeholder={t.placeholder}
                  value={current.text}
                  onReach={warm}
                  onChange={(text) => change({ text })}
                />
              )}
              {look.palettes && (
                <StagePalettes
                  texts={t}
                  palettes={look.palettes}
                  colors={colors}
                  value={current.palette}
                  onChange={(palette) => change({ palette })}
                />
              )}
            </div>
          </div>
          <div className="flex flex-col gap-5 lg:col-span-5">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <OpenImage href={own} />
              <p className="text-fg-muted max-w-60 text-sm">
                {t.opens}
                <span className="pointer-coarse:hidden">{t.dropped}</span>.
              </p>
            </div>
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

/** A look, whole, over the one before it: it dissolves in as it arrives. */
function StageLayer({
  layer,
  texts,
  hidden,
  onIn,
}: {
  layer: Layer;
  texts: StageTexts;
  hidden: boolean;
  onIn: () => void;
}) {
  const [arrived, setArrived] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { drawn, id, key, still } = layer;

  useLayoutEffect(() => {
    if (!drawn || !canvas.current) return;
    canvas.current.width = drawn.width;
    canvas.current.height = drawn.height;
    canvas.current.getContext("2d")?.drawImage(drawn, 0, 0);
  }, [drawn]);

  const picture = {
    className: cn(
      "stage-picture pixelated",
      // The first look comes in over the photograph, slowly enough to see
      // what happens to it.
      !arrived && !still && (key === 0 ? "stage-intro" : "stage-in"),
    ),
    onAnimationEnd: () => {
      setArrived(true);
      onIn();
    },
  };
  const label = hidden ? undefined : `${texts.scene}. ${texts.lines[id]}`;

  if (drawn) {
    return (
      <canvas
        ref={canvas}
        role={label && "img"}
        aria-label={label}
        aria-hidden={label ? undefined : true}
        {...picture}
      />
    );
  }
  const { src, width, height } = stageLook(id);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={pictureUrl(src)}
      alt={label ?? ""}
      width={width}
      height={height}
      {...picture}
    />
  );
}

/** One of the editor's sliders, by its name there. */
function StageRange({
  slider,
  texts: { label, reset },
  value,
  onReach,
  onChange,
}: {
  slider: StageSlider;
  texts: { label: string; reset: string };
  value: number;
  onReach: () => void;
  onChange: (value: number) => void;
}) {
  const id = useId();
  const { readout: read } = useSiteTexts();
  const { min, max, step, start, readout } = slider;
  const shown = read(readout.show(value));
  return (
    <div>
      <div className="flex min-h-6 items-center justify-between gap-2">
        <label htmlFor={id} className="text-label text-fg-muted">
          {label}
        </label>
        <span className="flex items-center gap-1">
          {value !== start && (
            <button
              type="button"
              aria-label={reset}
              onClick={() => {
                onChange(start);
                // The button goes with the change: the slider takes its focus.
                document.getElementById(id)?.focus();
              }}
              className={cn(
                "text-fg-muted hover:text-fg hover:bg-hover grid size-6 place-items-center rounded-md transition-colors",
                focusRing,
              )}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
            </button>
          )}
          <output htmlFor={id} className="text-readout text-fg-muted">
            {shown}
          </output>
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={shown}
        onFocus={onReach}
        onPointerDown={onReach}
        onChange={(event) => onChange(Number(event.target.value))}
        className="range-hairline w-full"
        style={
          { "--filled": (value - min) / (max - min) } as React.CSSProperties
        }
      />
    </div>
  );
}

/** The words the characters are drawn with. */
function StageText({
  label,
  placeholder,
  value,
  onReach,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onReach: () => void;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={id}
        className="text-label text-fg-muted flex min-h-6 items-center"
      >
        {label}
      </label>
      <input
        id={id}
        type="text"
        maxLength={40}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        onFocus={onReach}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          "border-input text-ui placeholder:text-fg-subtle h-9 w-full rounded-full border bg-transparent px-3.5",
          focusRing,
        )}
      />
    </div>
  );
}

/** The palettes the pixels can be drawn with. */
function StagePalettes({
  texts,
  palettes,
  colors,
  value,
  onChange,
}: {
  texts: StageTexts;
  palettes: NonNullable<StageLook["palettes"]>;
  colors: Record<string, readonly string[]>;
  value: StageValues["palette"];
  onChange: (id: StageValues["palette"]) => void;
}) {
  return (
    <fieldset>
      <legend className="text-label text-fg-muted flex min-h-6 items-center">
        {texts.palette}
      </legend>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {palettes.map((id) => (
          <label key={id} className="cursor-pointer">
            <input
              type="radio"
              name="stage-palette"
              value={id}
              checked={id === value}
              onChange={() => onChange(id)}
              className="peer sr-only"
            />
            <span className="text-label border-line hover:border-line-strong peer-checked:border-fg peer-focus-visible:outline-focus flex h-9 items-center gap-2 rounded-full border pr-3.5 pl-2.5 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
              <span
                aria-hidden="true"
                className="h-3.5 w-7 rounded-full"
                style={{ background: paletteStripes(colors[id]) }}
              />
              {texts.palettes[id]}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
