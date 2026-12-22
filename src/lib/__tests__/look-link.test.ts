import { describe, expect, it } from "vitest";
import { MIN_SCALE } from "@/lib/editor/settings";
import { decodeSettings, SHARE_PARAM } from "@/lib/editor/share";
import { lookHref } from "@/lib/look-link";
import { getWork, workResult, workSettings, WORKS } from "@/lib/works";

const settingsOf = (href: string) => {
  const { pathname, searchParams } = new URL(href, "https://site.test");
  expect(pathname).toBe("/editor");
  // Only settings: the visitor brings the image.
  expect([...searchParams.keys()]).toEqual([SHARE_PARAM]);
  return decodeSettings(searchParams.get(SHARE_PARAM)!)!.settings;
};

describe("a look for an image of the visitor's own", () => {
  it("keeps every setting but the size, which the editor finds", () => {
    for (const work of WORKS) {
      const settings = workSettings(work);
      const { scale, ...look } = settingsOf(
        lookHref(settings, workResult(work)),
      );
      expect({ ...look, scale: settings.scale }, work.slug).toEqual(settings);
      if (scale !== null) expect(scale).toBeGreaterThanOrEqual(MIN_SCALE);
    }
    const wave = getWork("the-great-wave")!;
    expect(
      settingsOf(lookHref(workSettings(wave), workResult(wave))).scale,
    ).toBeNull();
  });

  it("asks for few pixels where the look is made of them", () => {
    const settings = workSettings(getWork("overworld")!);
    const { scale } = settingsOf(
      lookHref(settings, { width: 160, height: 144 }),
    );
    // A photo 1600 px long comes out 160.
    expect(scale).toBeCloseTo(0.1);
  });
});
