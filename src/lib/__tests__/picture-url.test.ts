import { describe, expect, it } from "vitest";
import { pictureVersions } from "../../../scripts/picture-versions.mjs";
import VERSIONS from "@/data/picture-versions.json";
import { pictureUrl } from "@/lib/picture-url";

describe("the pictures' addresses", () => {
  it("change with the files: run scripts/picture-versions.mjs after one", () => {
    expect(VERSIONS).toEqual(pictureVersions());
  });

  it("carry the version of the folder a picture is in", () => {
    expect(pictureUrl("/stage/ink.png")).toBe(
      `/stage/ink.png?v=${VERSIONS.stage}`,
    );
    expect(pictureUrl("/gallery/originals/v8.jpg")).toBe(
      `/gallery/originals/v8.jpg?v=${VERSIONS.gallery}`,
    );
  });

  it("are the path alone for any other file", () => {
    expect(pictureUrl("/samples/whale.jpg")).toBe("/samples/whale.jpg");
    expect(pictureUrl("/icon.svg")).toBe("/icon.svg");
  });
});
