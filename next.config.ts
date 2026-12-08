import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  async redirects() {
    // Activity はホームのファーストビューの下へ移した。
    // 履歴書などに書いた古い URL から来ても、その場所に着くようにする
    return [
      { source: "/works", destination: "/#activity", permanent: true },
      { source: "/activity", destination: "/#activity", permanent: true },
    ];
  },
};

export default nextConfig;
