/**
 * The pictures behind the editor's `?sample=` links (generated: see
 * scripts/generate-previews.mjs). The sample is a procedural synthwave
 * sunset: a long sky gradient, lit clouds, a striped yellow sun, mountains
 * and a blue-white grid over a glossy floor, lit in HDR so it spans black to
 * white (scripts/sample-scene.mjs).
 */

export const SAMPLE_IMAGE = {
  src: "/samples/synthwave-sunset.png",
  name: "synthwave-sunset.png",
  width: 1800,
  height: 1200,
} as const;

/**
 * Animated sample: the same scene with the grid rolling toward the camera,
 * the sun's stripes moving down, drifting clouds and a rippling reflection,
 * over one seamless loop. 256 colors, not dithered.
 */
export const ANIMATED_SAMPLE = {
  src: "/samples/synthwave-sunset.gif",
  name: "synthwave-sunset.gif",
  width: 360,
  height: 240,
  frames: 36,
  /** Milliseconds per frame. */
  delay: 80,
} as const;
