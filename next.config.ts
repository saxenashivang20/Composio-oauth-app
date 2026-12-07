import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // guides + verification JSON are read at runtime; ship them with every server function
  outputFileTracingIncludes: { "/**": ["./data/**/*"] },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
