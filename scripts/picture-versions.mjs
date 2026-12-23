// The version of each folder of pictures the pages show: a short hash of what
// its files hold. src/lib/picture-url.ts puts it in the pictures' addresses,
// so a browser that keeps one asks again when it changes. The scripts that
// write pictures run this too; after changing a file by hand, run it alone:
//
//   node scripts/picture-versions.mjs
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const FOLDERS = ["bust", "editor", "figures", "gallery", "palettes", "stage"];

/** The files under a folder of public, but for what the system leaves there. */
const filesUnder = (folder) =>
  readdirSync(join("public", folder), { withFileTypes: true })
    .filter(({ name }) => !name.startsWith("."))
    .flatMap((entry) => {
      const path = `${folder}/${entry.name}`;
      return entry.isDirectory() ? filesUnder(path) : [path];
    });

/** Every folder's version, by its name. */
export const pictureVersions = () =>
  Object.fromEntries(
    FOLDERS.map((folder) => {
      const hash = createHash("sha256");
      for (const path of filesUnder(folder).sort()) {
        hash.update(`${path}\n`).update(readFileSync(join("public", path)));
      }
      return [folder, hash.digest("hex").slice(0, 8)];
    }),
  );

export function writePictureVersions() {
  const versions = pictureVersions();
  writeFileSync(
    "src/data/picture-versions.json",
    `${JSON.stringify(versions, null, 2)}\n`,
  );
  console.log("versions → src/data/picture-versions.json");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) writePictureVersions();
