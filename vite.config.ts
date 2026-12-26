import path from "node:path";

import tailwindcss from "@tailwindcss/vite";
import { voidReact } from "@void/react/plugin";
import { defineConfig, lazyPlugins } from "vite-plus";
import { voidPlugin } from "void";

import { buildDataPlugin } from "./plugins/build-data";
import { contentPlugin } from "./plugins/content";
import { editorPlugin } from "./plugins/editor";
import { fontsPlugin } from "./plugins/fonts";
import { imagesPlugin } from "./plugins/images";
import { siteFilesPlugin } from "./plugins/site-files";

export default defineConfig({
  fmt: {
    printWidth: 80,
    sortImports: {},
    sortTailwindcss: { stylesheet: "./src/styles/globals.css" },
    ignorePatterns: ["content", "src/db/migrations", "void.lock.json"],
  },
  lint: {
    plugins: [
      "typescript",
      "react",
      "jsx-a11y",
      "import",
      "unicorn",
      "oxc",
      "vitest",
    ],
    categories: {
      correctness: "error",
      suspicious: "error",
    },
    rules: {
      "react/react-in-jsx-scope": "off",
      "import/no-unassigned-import": "off",
    },
    overrides: [
      {
        files: ["src/components/about/about-dialogue.tsx"],
        rules: {
          "react/set-state-in-effect": "off",
          "react/immutability": "off",
          "jsx-a11y/no-noninteractive-element-interactions": "off",
          "unicorn/consistent-function-scoping": "off",
        },
      },
    ],
  },
  plugins: lazyPlugins(() => [
    buildDataPlugin(),
    contentPlugin(),
    editorPlugin(),
    fontsPlugin(),
    imagesPlugin(),
    siteFilesPlugin(),
    tailwindcss(),
    voidPlugin(),
    voidReact({
      prefetch: { defaultStrategy: ["visible", "hover"], cacheFor: "5m" },
    }),
  ]),
  resolve: {
    alias: { "@/": `${path.resolve("src")}/` },
  },
  test: { include: ["{src,plugins}/**/*.test.ts"] },
});
