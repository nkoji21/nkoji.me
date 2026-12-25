import { defineConfig } from "void/config";

export default defineConfig({
  sourceDir: "src",
  output: "static",
  head: {
    title: "nkoji",
    titleTemplate: "%s / nkoji",
    htmlAttrs: { lang: "ja" },
    meta: [
      { charset: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
    ],
    link: [
      { rel: "icon", href: "/favicon.ico", sizes: "256x256" },
      { rel: "icon", href: "/icon.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/apple-icon.png" },
    ],
  },
});
