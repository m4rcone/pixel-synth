"use client";

import { useEditorActions, useEditorState } from "@/contexts/editor-context";
import { useOptionPreview } from "@/hooks/use-option-preview";
import {
  getAlgorithm,
  previewPalette,
  unmixedAlgorithm,
} from "@/lib/algorithms";
import { isPaletteId } from "@/lib/palettes";
import { screenLpi } from "@/lib/editor/print";
import { DEGREES, LINES, PERCENT, PIXELS, WHOLE } from "@/lib/editor/readouts";
import {
  DEFAULT_SETTINGS,
  effectiveScan,
  renderSize,
  SCAN_DEFAULTS,
  SCREEN_LIMITS,
  THRESHOLD_LIMITS,
  type ScanOrder,
  type ScreenSettings,
  type ScreenShape,
} from "@/lib/editor/settings";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlgorithmPicker } from "./algorithm-picker";
import { AsciiControls } from "./ascii-controls";
import { Fold } from "./fold";
import { InfoTip } from "./info-tip";
import { SeedField } from "./seed-field";
import { SliderField } from "./slider-field";

const SCANS: { value: Exclude<ScanOrder, "auto">; label: string }[] = [
  { value: "serpentine", label: "Serpentine" },
  { value: "raster", label: "Raster" },
];
/** In the order a print shop lists them: the round ones, then the angular. */
const SHAPES: { value: ScreenShape; label: string }[] = [
  { value: "round", label: "Round" },
  { value: "ellipse", label: "Ellipse" },
  { value: "square", label: "Square" },
  { value: "diamond", label: "Diamond" },
  { value: "cross", label: "Cross" },
];
const isShape = (value: string): value is ScreenShape =>
  SHAPES.some((shape) => shape.value === value);
/** Why an algorithm that mixes palette colors has none to mix here. */
const UNMIXED_WHY = {
  mono: "in 1-bit it gives",
  cmyk: "CMYK dithers each ink alone, so it gives",
  palette: "matched by brightness, it gives",
  rgb: "RGB dithers each light alone, so it gives",
} as const;
const LINEAR_HINT =
  "Dithers the light itself, so midtones keep their brightness. Off, the classic look: midtones come out lighter.";

export function DitherControls() {
  const { status, source, settings, print } = useEditorState();
  const { update, commit } = useEditorActions();
  const disabled = status === "empty";
  // Before an image loads, settings are stored and rendered on arrival.
  const apply = status === "ready" ? commit : update;
  // With a print size, a screen's ruling: the number a print shop asks for.
  const lpi =
    source && print
      ? screenLpi(
          renderSize(source.pixels, settings).width,
          print,
          settings.screen.size,
        )
      : null;
  const algorithm =
    settings.algorithm !== "none"
      ? getAlgorithm(settings.algorithm)
      : undefined;
  const category = algorithm?.category;
  const errorDiffusion = category === "error-diffusion";
  const { list, content, option } = useOptionPreview();
  const setScreen = (set: typeof update, patch: Partial<ScreenSettings>) =>
    set(({ screen }) => ({ screen: { ...screen, ...patch } }));
  // Error diffusion reacts to every pixel, so small changes between frames
  // ripple across the whole pattern.
  const shimmers = !!source?.animation && errorDiffusion;
  const scan = effectiveScan(settings.algorithm, settings.scan);
  // Palettes pick the nearest color; the threshold is 1-bit's (mono, inks).
  const thresholded = settings.color.mode !== "palette";
  // Knoll and Yliluoma mix palette colors: with none to mix, they give their
  // Bayer matrix's very pixels, so the hint says so and offers colors.
  const { mode, match } = settings.color;
  const unmixed =
    algorithm && !(mode === "palette" && match === "color")
      ? unmixedAlgorithm(algorithm)
      : null;
  const mixPalette = algorithm && previewPalette(algorithm);
  const mixWith =
    mode === "palette"
      ? { label: "Match by color", palette: settings.color.palette }
      : mixPalette && isPaletteId(mixPalette.id)
        ? { label: `Use ${mixPalette.name}`, palette: mixPalette.id }
        : undefined;
  const hints = [shimmers && "algorithm-hint", unmixed && "algorithm-mix-hint"]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="algorithm" className="text-label text-fg-muted">
          Algorithm
        </Label>
        <AlgorithmPicker
          value={settings.algorithm}
          onChange={(algorithm) => apply({ algorithm })}
          disabled={disabled}
          describedBy={hints || undefined}
        />
        {shimmers && (
          <p id="algorithm-hint" className="text-fg-muted text-hint">
            Error diffusion can shimmer between frames; Bayer or Blue Noise stay
            stable.
          </p>
        )}
        {unmixed && algorithm && (
          <div className="flex flex-col items-start gap-2">
            <p id="algorithm-mix-hint" className="text-fg-muted text-hint">
              {algorithm.shortName} mixes palette colors: {UNMIXED_WHY[mode]}{" "}
              the same result as {unmixed.name}.
            </p>
            {mixWith && (
              <Button
                type="button"
                variant="quiet"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  apply(({ color }) => ({
                    color: {
                      ...color,
                      mode: "palette",
                      palette: mixWith.palette,
                      match: "color",
                    },
                  }))
                }
              >
                {mixWith.label}
              </Button>
            )}
          </div>
        )}
      </div>

      {errorDiffusion && (
        <SliderField
          id="dither-diffusion"
          label="Error diffusion"
          value={settings.diffusion}
          defaultValue={DEFAULT_SETTINGS.diffusion}
          min={0}
          max={1}
          step={0.01}
          disabled={disabled}
          readout={PERCENT}
          onChange={(diffusion) => update({ diffusion })}
          onCommit={(diffusion) => apply({ diffusion })}
        />
      )}

      {settings.algorithm === "random-dither" && <SeedField id="dither-seed" />}

      {thresholded && (
        <div className="flex flex-col gap-1">
          <SliderField
            id="dither-threshold"
            label="Threshold"
            value={settings.threshold}
            defaultValue={DEFAULT_SETTINGS.threshold}
            min={THRESHOLD_LIMITS.min}
            max={THRESHOLD_LIMITS.max}
            step={1}
            disabled={disabled}
            readout={WHOLE}
            onChange={(threshold) => update({ threshold })}
            onCommit={(threshold) => apply({ threshold })}
          />
          {errorDiffusion &&
            settings.threshold !== DEFAULT_SETTINGS.threshold && (
              <p className="text-fg-muted text-hint">
                Error diffusion keeps the tone: the threshold changes the
                texture.
              </p>
            )}
        </div>
      )}

      {category === "screen" && (
        <>
          <SliderField
            id="dither-screen-size"
            label="Screen size"
            value={settings.screen.size}
            defaultValue={DEFAULT_SETTINGS.screen.size}
            min={SCREEN_LIMITS.size.min}
            max={SCREEN_LIMITS.size.max}
            step={1}
            disabled={disabled}
            readout={PIXELS}
            onChange={(size) => setScreen(update, { size })}
            onCommit={(size) => setScreen(apply, { size })}
            hint={
              lpi === null
                ? undefined
                : `${Number(lpi.toFixed(1))} LPI at ${print!.width} ${print!.unit} wide`
            }
          />
          <SliderField
            id="dither-screen-angle"
            label="Screen angle"
            value={settings.screen.angle}
            defaultValue={DEFAULT_SETTINGS.screen.angle}
            min={SCREEN_LIMITS.angle.min}
            max={SCREEN_LIMITS.angle.max}
            // Steps of 7.5° reach the classic angles: 0, 15, 22.5, 45, 75.
            step={7.5}
            disabled={disabled}
            readout={DEGREES}
            onChange={(angle) => setScreen(update, { angle })}
            onCommit={(angle) => setScreen(apply, { angle })}
          />
          {settings.algorithm === "line-screen" && (
            <>
              <SliderField
                id="dither-screen-displace"
                label="Displacement"
                value={settings.screen.displace}
                defaultValue={DEFAULT_SETTINGS.screen.displace}
                min={SCREEN_LIMITS.displace.min}
                max={SCREEN_LIMITS.displace.max}
                step={0.05}
                disabled={disabled}
                readout={LINES}
                onChange={(displace) => setScreen(update, { displace })}
                onCommit={(displace) => setScreen(apply, { displace })}
                info="Lifts the lines where the image is bright, like an oscilloscope or an old TV. Measured in line spacings."
              />
              <SliderField
                id="dither-screen-wave"
                label="Wave"
                value={settings.screen.wave}
                defaultValue={DEFAULT_SETTINGS.screen.wave}
                min={SCREEN_LIMITS.wave.min}
                max={SCREEN_LIMITS.wave.max}
                step={0.05}
                disabled={disabled}
                readout={LINES}
                onChange={(wave) => setScreen(update, { wave })}
                onCommit={(wave) => setScreen(apply, { wave })}
              />
              {settings.screen.wave > 0 && (
                <SliderField
                  id="dither-screen-wavelength"
                  label="Wave length"
                  value={settings.screen.wavelength}
                  defaultValue={DEFAULT_SETTINGS.screen.wavelength}
                  min={SCREEN_LIMITS.wavelength.min}
                  max={SCREEN_LIMITS.wavelength.max}
                  step={1}
                  disabled={disabled}
                  readout={LINES}
                  onChange={(wavelength) => setScreen(update, { wavelength })}
                  onCommit={(wavelength) => setScreen(apply, { wavelength })}
                />
              )}
            </>
          )}
          {settings.algorithm === "halftone" && (
            <div className="flex flex-col gap-2">
              <Label
                htmlFor="dither-screen-shape"
                className="text-label text-fg-muted"
              >
                Dot shape
              </Label>
              <Select
                {...list}
                value={settings.screen.shape}
                onValueChange={(shape) => {
                  if (isShape(shape)) setScreen(apply, { shape });
                }}
                disabled={disabled}
              >
                <SelectTrigger id="dither-screen-shape" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent {...content}>
                  {SHAPES.map((shape) => (
                    <SelectItem
                      key={shape.value}
                      value={shape.value}
                      {...option(({ screen }) => ({
                        screen: { ...screen, shape: shape.value },
                      }))}
                    >
                      {shape.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </>
      )}

      {category === "ascii" && (
        <AsciiControls outline={settings.algorithm === "edge-ascii"} />
      )}

      <Fold
        title="More options"
        about="the dither"
        changed={
          Number(scan !== null && settings.scan !== "auto") +
          Number(settings.linear)
        }
      >
        {scan && (
          <div className="flex flex-col gap-2">
            <span className="text-label text-fg-muted">Scan order</span>
            <Segmented
              label="Scan order"
              options={SCANS}
              value={scan}
              // The algorithm's own order stays "auto", so it follows the
              // algorithm when another one is picked.
              onChange={(order) =>
                apply({
                  scan:
                    order === SCAN_DEFAULTS[settings.algorithm]
                      ? "auto"
                      : order,
                })
              }
              disabled={disabled}
            />
          </div>
        )}

        <div className="flex items-center gap-2">
          <Checkbox
            id="dither-linear"
            checked={settings.linear}
            onCheckedChange={(checked) => apply({ linear: checked === true })}
            disabled={disabled}
            aria-describedby="dither-linear-hint"
          />
          <Label htmlFor="dither-linear" className="text-label">
            Linear light
          </Label>
          <InfoTip label="Linear light">{LINEAR_HINT}</InfoTip>
          <p id="dither-linear-hint" className="sr-only">
            {LINEAR_HINT}
          </p>
        </div>
      </Fold>
    </div>
  );
}
