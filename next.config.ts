import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root to this project. Without this, turbopack walks up
  // and finds an unrelated bun.lock in the user's home dir.
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
