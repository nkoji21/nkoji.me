import path from "node:path";

import { defineConfig } from "vite-plus";

export default defineConfig({
  resolve: { alias: { "@/": `${path.resolve("src")}/` } },
  test: { include: ["{src,plugins}/**/*.test.ts"] },
});
