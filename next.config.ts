import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A package-lock.json in a parent directory (C:\Users\Dhivy) makes Next.js
  // misdetect the workspace root; pin it explicitly to this project.
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
