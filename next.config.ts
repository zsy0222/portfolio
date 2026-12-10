import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const nextConfig: NextConfig = {
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  async rewrites() {
    const edition = "/editions/starlit";
    return {
      beforeFiles: [
        { source: "/", destination: edition + "/index.html" },
        ...["feed.xml", "robots.txt", "sitemap.xml", "social/river.jpg"].map((name) => ({
          source: "/" + name, destination: edition + "/" + name,
        })),
        ...["audio", "fonts", "media", "projects", "views"].map((name) => ({
          source: "/assets/" + name + "/:path*", destination: edition + "/assets/" + name + "/:path*",
        })),
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    // The embedded comment frame loads the site's theme and Songti fonts.
    return [
      { source: "/files/:path*", has: [{type:"query",key:"wiki-download",value:"1"}],
        headers: [{key:"Content-Disposition",value:"attachment"}, {key:"X-Content-Type-Options",value:"nosniff"}] },
      ...["/giscus-dark.css", "/giscus-light.css", "/fonts/songti/:path*"].map((source) => ({
      source,
      headers: [{ key: "Access-Control-Allow-Origin", value: "https://giscus.app" }],
    })),
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
    ],
  },
};

export default function configForPhase(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD || phase === PHASE_DEVELOPMENT_SERVER) {
    execFileSync(process.execPath, [join(process.cwd(), "scripts", "wiki-download-index.mjs")], { stdio: "inherit" });
    execFileSync(process.execPath, [join(process.cwd(), "scripts", "materialize-starlit.mjs")], { stdio: "inherit" });
  }
  return nextConfig;
}
