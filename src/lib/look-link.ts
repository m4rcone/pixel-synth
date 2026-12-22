import {
  MIN_SCALE,
  type EditorSettings,
  type ImageSize,
} from "@/lib/editor/settings";
import { encodeSettings, SHARE_PARAM } from "@/lib/editor/share";

/** Up to this many pixels, the size of a picture is part of its look. */
const FEW_PIXELS = 320 * 240;
/** The longest side of the photo a look is most likely to land on. */
const USUAL_PHOTO = 1600;

/**
 * The editor with the settings of a picture `size` large, for an image of
 * the visitor's own. The image opens at the size the editor finds for it,
 * except where the look is made of few pixels: a link can only ask for a
 * share of the image's size, so it asks for the one that leaves a photo of
 * the usual size about as few.
 */
export function lookHref(
  settings: EditorSettings,
  { width, height }: ImageSize,
) {
  const scale =
    width * height <= FEW_PIXELS
      ? Math.max(MIN_SCALE, Math.max(width, height) / USUAL_PHOTO)
      : null;
  return `/editor?${SHARE_PARAM}=${encodeSettings({ ...settings, scale })}`;
}
