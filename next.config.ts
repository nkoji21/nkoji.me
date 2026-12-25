import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  async redirects() {
    return [
      { source: "/works", destination: "/#activity", permanent: true },
      { source: "/activity", destination: "/#activity", permanent: true },
    ];
  },
};

export default nextConfig;
