import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["4bcd-154-159-254-66.ngrok-free.app"],
  /* config options here */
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
