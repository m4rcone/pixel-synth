/**
 * What the stage's controls mean to the editor's engine (see stage.ts), and
 * the engine itself, in its worker: loaded with the first touch.
 */

import { RenderClient } from "@/lib/editor/render-client";
import {
  asciiCharacters,
  ASCII_LIMITS,
  DEFAULT_SETTINGS,
  type EditorSettings,
} from "@/lib/editor/settings";
import { encodeSettings, SHARE_PARAM } from "@/lib/editor/share";
import {
  ascii,
  filters,
  ink,
  inks,
  palette,
  screen,
  type Patch,
} from "@/lib/patches";
import { pictureUrl } from "@/lib/picture-url";
import {
  STAGE_COLORS,
  STAGE_PHOTO,
  STAGE_SIZES,
  STAGE_WORK,
  type StageLook,
  type StageValues,
} from "@/lib/stage";

const base = DEFAULT_SETTINGS;

const SETTINGS: Record<StageLook["id"], (values: StageValues) => Patch> = {
  ink: ({ sliders }) => ({
    algorithm: "floyd-steinberg",
    ...palette(base, "riso"),
    ...filters({ contrast: sliders.contrast }),
    misregister: sliders.misregister,
  }),
  dots: ({ sliders }) => ({
    algorithm: "halftone",
    ...screen({ size: sliders.size, angle: sliders.angle }),
    ...ink("#0B1026", "#FF5A1F"),
    ...filters({ contrast: 0.2 }),
  }),
  lines: ({ sliders }) => ({
    algorithm: "line-screen",
    ...screen({
      size: 6,
      angle: 0,
      displace: sliders.displace,
      wave: sliders.wave,
    }),
    ...ink("#F2EEE3", "#0B1026"),
    ...filters({ blackPoint: 10 }),
  }),
  letters: ({ sliders, text }) => {
    const typed = asciiCharacters(text, ASCII_LIMITS.text, true).trim();
    return {
      algorithm: "ascii",
      ...ascii({
        size: sliders.characters,
        // A space after the words, so they don't run into each other.
        ...(typed && { set: "text", text: `${typed} ` }),
      }),
      ...ink("#7CFFB2", "#050A07"),
      ...filters({ contrast: 0.35, gamma: 1.1 }),
    };
  },
  pixels: ({ palette: id }) => ({
    algorithm: "bayer-4-4",
    ...(id === "custom" ? inks(base, STAGE_COLORS) : palette(base, id)),
  }),
};

/** The editor's settings for a look as `values` have it. */
export function stageSettings(
  look: StageLook,
  values: StageValues,
): EditorSettings {
  const { output } = values.sliders;
  return {
    ...base,
    ...SETTINGS[look.id](values),
    scale: output === undefined ? 1 / 2 : STAGE_SIZES[output],
  };
}

/** Where a look as it stands opens in the editor. */
export type StageLinks = {
  /** On the stage's own scene. */
  scene: string;
  /** On an image of the visitor's own. */
  own: string;
};

/**
 * An image of the visitor's own opens at the size the editor finds for it,
 * except in the look whose pixels are the point: that one keeps its share of
 * the image's size.
 */
export function stageLinks(look: StageLook, values: StageValues): StageLinks {
  const settings = stageSettings(look, values);
  const own = "output" in values.sliders ? settings.scale : null;
  const code = encodeSettings(settings);
  const ownCode = encodeSettings({ ...settings, scale: own });
  return {
    scene: `/editor?work=${STAGE_WORK}&${SHARE_PARAM}=${code}`,
    own: `/editor?${SHARE_PARAM}=${ownCode}`,
  };
}

/** The engine with the stage's picture loaded, ready to draw looks of it. */
export async function startStage() {
  const image = new Image();
  image.src = pictureUrl(STAGE_PHOTO.src);
  await image.decode();
  const { width, height } = STAGE_PHOTO;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas unavailable");
  context.drawImage(image, 0, 0, width, height);
  const bitmap = await createImageBitmap(canvas);
  const { data } = context.getImageData(0, 0, width, height);
  const client = new RenderClient();
  client.setSource([{ data, width, height }], [bitmap]);
  return {
    render: (look: StageLook, values: StageValues) =>
      client.preview(stageSettings(look, values)),
    stop: () => client.dispose(),
  };
}

export type Stage = Awaited<ReturnType<typeof startStage>>;
