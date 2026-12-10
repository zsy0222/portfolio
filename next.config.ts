import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

import portfolioRoutes from "./releases/portfolio/routes.json";

const nextConfig: NextConfig = {
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  async redirects() {
    return [
      ...["/versions", "/versions/index.html"].map((source) => ({
        source, destination: "/", permanent: false,
        missing: [{ type: "query" as const, key: "from" }],
      })),
      { source: "/editions/starlit", destination: "/", permanent: false },
      { source: "/editions/starlit/index.html", destination: "/", permanent: false },
    ];
  },
  async rewrites() {
    const edition = "/editions/starlit";
    return {
      beforeFiles: [
        ...portfolioRoutes,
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
    for (const script of ["wiki-download-index.mjs","materialize-starlit.mjs","materialize-portfolio.mjs"]) {
      execFileSync(process.execPath, [join(process.cwd(), "scripts", script)], { stdio: "inherit" });
    }
  }
  return nextConfig;
}
