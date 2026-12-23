import type { NextConfig } from "next";
import VERSIONS from "./src/data/picture-versions.json";

// Work around a Vercel adapter crash in Next 16.2.6 where Preview Comments
// injection receives an undefined projectDir during `modifyConfig`. Next passes
// it again (16.5.3 does): once a preview deploys without this, it can go.
if (process.env.VERCEL_PREVIEW_COMMENTS_ENABLED === "1") {
  process.env.VERCEL_PREVIEW_COMMENTS_ENABLED = "0";
}

const live = process.env.NODE_ENV === "production";

/**
 * Any deployment but the public one (a preview, a staging address) is the
 * whole site a second time, so search engines are asked to leave it out.
 * Vercel asks them itself, but not when a domain of ours points at a branch.
 */
const unlisted =
  process.env.VERCEL_ENV !== undefined &&
  process.env.VERCEL_ENV !== "production";

/**
 * A picture the optimizer serves, and only as the pages ask for it. In
 * development, at any version: this file isn't read again when one changes.
 */
const optimized = (pathname: string, version: string) =>
  live ? { pathname, search: `?v=${version}` } : { pathname };

const nextConfig: NextConfig = {
  experimental: { globalNotFound: true },
  // Playwright reaches a running `npm run dev` at 127.0.0.1; without this,
  // Next blocks its dev resources there and the page never hydrates.
  allowedDevOrigins: ["127.0.0.1"],
  images: {
    localPatterns: [
      optimized("/gallery/originals/*", VERSIONS.gallery),
      optimized("/bust/original.jpg", VERSIONS.bust),
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          ...(unlisted ? [{ key: "X-Robots-Tag", value: "noindex" }] : []),
        ],
      },
      {
        // A picture keeps its name when it changes, but not its address: that
        // carries a version (src/lib/picture-url.ts), so a browser can keep
        // it. Without one, a file is checked again every time. Only files:
        // some of the folders are pages too.
        source: `/:folder(${Object.keys(VERSIONS).join("|")})/:file(.+\\.(?:png|jpg|webp|gif|svg))`,
        has: [{ type: "query", key: "v" }],
        headers: [
          {
            key: "Cache-Control",
            value: live
              ? "public, max-age=31536000, immutable"
              : "public, max-age=0",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
