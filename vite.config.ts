import path from "node:path";

import tailwindcss from "@tailwindcss/vite";
import { voidReact } from "@void/react/plugin";
import { defineConfig } from "vite";
import { voidPlugin } from "void";

import { buildDataPlugin } from "./plugins/build-data";
import { contentPlugin } from "./plugins/content";
import { editorPlugin } from "./plugins/editor";
import { fontsPlugin } from "./plugins/fonts";
import { imagesPlugin } from "./plugins/images";
import { siteFilesPlugin } from "./plugins/site-files";

export default defineConfig({
  plugins: [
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
  ],
  resolve: {
    alias: { "@/": `${path.resolve("src")}/` },
  },
});
