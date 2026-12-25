import type { Plugin } from "vite";
import { getAllPostMeta } from "../src/lib/blog";
import type { PostMeta } from "../src/lib/blog/schema";
import { ogImagePath } from "../src/lib/seo";
import { SITE_URL } from "../src/lib/site";
import { renderOgImage } from "./og-image";

const STATIC_PATHS = ["/", "/about", "/blog", "/contact"];

function sitemap(posts: PostMeta[]) {
  const entries = [
    ...STATIC_PATHS.map((path) => `<url><loc>${SITE_URL}${path}</loc></url>`),
    ...posts.map(
      ({ slug, date }) =>
        `<url><loc>${SITE_URL}/blog/${slug}</loc><lastmod>${date}</lastmod></url>`,
    ),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>
`;
}

type SiteFile = { type: string; render: () => Promise<string | Uint8Array> };

async function listSiteFiles(): Promise<Map<string, SiteFile>> {
  const posts = await getAllPostMeta();
  return new Map<string, SiteFile>([
    [
      "/sitemap.xml",
      { type: "application/xml", render: async () => sitemap(posts) },
    ],
    ...posts.map((post): [string, SiteFile] => [
      ogImagePath(post.slug),
      { type: "image/png", render: () => renderOgImage(post) },
    ]),
  ]);
}

export function siteFilesPlugin(): Plugin {
  return {
    name: "nkoji:site-files",
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const pathname = request.url?.split("?")[0] ?? "";
        if (!/^\/(?:og\/|sitemap\.xml$)/.test(pathname)) return next();
        const file = (await listSiteFiles()).get(pathname);
        if (!file) return next();
        response.setHeader("content-type", file.type);
        response.end(await file.render());
      });
    },
    async generateBundle() {
      if (this.environment.name !== "client") return;
      const files = await listSiteFiles();
      await Promise.all(
        [...files].map(async ([pathname, { render }]) => {
          this.emitFile({
            type: "asset",
            fileName: pathname.slice(1),
            source: await render(),
          });
        }),
      );
    },
  };
}
