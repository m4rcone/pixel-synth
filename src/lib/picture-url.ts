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
