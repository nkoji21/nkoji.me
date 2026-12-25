import { defineConfig } from "void/config";

export default defineConfig({
  sourceDir: "src",
  output: "static",
  cloudflare: {
    name: "nkoji-me",
    routes: [{ pattern: "www.nkoji.me", custom_domain: true }],
    ratelimits: [
      {
        name: "LIKE_LIMITER",
        namespace_id: "1001",
        simple: { limit: 40, period: 60 },
      },
    ],
  },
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
      {
        rel: "alternate",
        type: "application/rss+xml",
        title: "nkoji",
        href: "/feed.xml",
      },
    ],
  },
});
