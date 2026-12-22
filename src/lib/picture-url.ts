import VERSIONS from "@/data/picture-versions.json";

/**
 * A picture's address on a page: its path, with the version of the folder it
 * is in (scripts/picture-versions.mjs). A browser can keep what it has seen,
 * and still asks for a picture that changed since. The path alone names the
 * file, for what reads it from the disk.
 */
export function pictureUrl(path: string) {
  const folder = path.split("/")[1];
  return folder in VERSIONS
    ? `${path}?v=${VERSIONS[folder as keyof typeof VERSIONS]}`
    : path;
}

/**
 * Loads a picture ahead of showing it, so that it doesn't come in as a gap.
 * One that can't be loaded isn't waited for.
 */
export async function pictureLoaded(path: string) {
  const image = new Image();
  image.src = pictureUrl(path);
  await image.decode().catch(() => {});
}
