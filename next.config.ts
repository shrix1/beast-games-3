import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";

const config: NextConfig = {
  // every page is a finished file; the only code that runs on a server is worker/index.ts
  ...(dev
    ? { rewrites: async () => [{ source: "/api/:path*", destination: "http://localhost:8787/api/:path*" }] }
    : { output: "export" as const }),
  images: { unoptimized: true },
};

export default config;
