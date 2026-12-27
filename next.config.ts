import { existsSync } from "node:fs";
import type { NextConfig } from "next";

// A static home page can be dropped into public/landing. Without one, the site opens on the dashboard.
const hasLanding = existsSync("public/landing/index.html");

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_HOME: hasLanding ? "1" : "" },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: { root: process.cwd() },
  rewrites: async () => (hasLanding ? [{ source: "/", destination: "/landing/index.html" }] : []),
  redirects: async () => (hasLanding ? [] : [{ source: "/", destination: "/dashboard", permanent: false }]),
};

export default nextConfig;
