import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output is only for the Render Docker image (small server bundle).
  // Vercel packages the app itself and chokes on standalone's file tracing
  // (next-server.js.nft.json ENOENT), so skip it when building on Vercel —
  // VERCEL=1 is set automatically during Vercel builds.
  output: process.env.VERCEL ? undefined : "standalone",
};

export default nextConfig;
