/**
 * The pictures behind the editor's `?sample=` links: a whale swimming over
 * the sea in front of the sun, a scene built in 3D for them. Wide flat
 * color, soft gradients and fine waves, from near black to near white, so
 * every color mode has something to work with. Like the gallery's originals,
 * the files are inputs, and neither is dithered.
 */

export const SAMPLE_IMAGE = {
  src: "/samples/whale.jpg",
  name: "whale.jpg",
  type: "image/jpeg",
  width: 1800,
  height: 1200,
} as const;

/** The same scene moving, one stroke of the tail in a seamless loop. */
export const ANIMATED_SAMPLE = {
  src: "/samples/whale.gif",
  name: "whale.gif",
  type: "image/gif",
  width: 360,
  height: 240,
  frames: 36,
  /** Milliseconds per frame. */
  delay: 80,
} as const;
