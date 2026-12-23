import { webManifest } from "@/lib/web-manifest";

/** The Portuguese pages' manifest, which their layout points to. */
export const dynamic = "force-static";

export function GET() {
  return new Response(JSON.stringify(webManifest("pt-br")), {
    headers: { "Content-Type": "application/manifest+json" },
  });
}
