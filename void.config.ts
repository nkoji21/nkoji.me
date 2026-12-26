import { defineConfig } from "void/config";

export default defineConfig({
  sourceDir: "src",
  output: "static",
  cloudflare: {
    name: "nkoji-me",
    routes: [{ pattern: "www.nkoji.me", custom_domain: true }],
    workers_dev: true,
    preview_urls: true,
    ratelimits: [
      {
        name: "LIKE_LIMITER",
        namespace_id: "1001",
        simple: { limit: 40, period: 60 },
      },
      {
        name: "COMMENT_LIMITER",
        namespace_id: "1002",
        simple: { limit: 5, period: 60 },
      },
      {
        name: "VIEW_LIMITER",
        namespace_id: "1003",
        simple: { limit: 30, period: 60 },
      },
    ],
    send_email: [{ name: "COMMENT_MAILER" }],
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
