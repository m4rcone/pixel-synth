import { afterEach, describe, expect, it, vi } from "vitest";
import { analyticsEnabled } from "../analytics";

/** What every address answers with, on a deployment of that kind. */
async function headersOn(environment: string | undefined) {
  vi.stubEnv("VERCEL_ENV", environment);
  vi.resetModules();
  const { default: config } = await import("../../../next.config");
  const everywhere = (await config.headers!()).find(
    ({ source }) => source === "/:path*",
  )!;
  return Object.fromEntries(
    everywhere.headers.map(({ key, value }) => [key, value]),
  );
}

afterEach(() => vi.unstubAllEnvs());

describe("deployments", () => {
  it("offers only the public site to search engines", async () => {
    // Vercel calls a custom environment, such as staging, a preview too.
    expect(await headersOn("preview")).toHaveProperty(
      "X-Robots-Tag",
      "noindex",
    );
    expect(await headersOn("production")).not.toHaveProperty("X-Robots-Tag");
    expect(await headersOn(undefined)).not.toHaveProperty("X-Robots-Tag");
  });

  it("sends the same security headers from all of them", async () => {
    const preview = await headersOn("preview");
    delete preview["X-Robots-Tag"];
    expect(preview).toEqual(await headersOn("production"));
    expect(preview).toHaveProperty("X-Frame-Options", "DENY");
  });

  it("counts visits with Google Analytics on the public site alone", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    expect(analyticsEnabled()).toBe(true);
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(analyticsEnabled()).toBe(false);
  });
});
