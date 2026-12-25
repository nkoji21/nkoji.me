import type { Plugin } from "vite";

import { getAllPostMeta } from "../src/lib/blog";
import type { PostMeta } from "../src/lib/blog/schema";
import { ogImagePath } from "../src/lib/seo";
import { SITE_URL } from "../src/lib/site";
import { renderOgImage } from "./og-image";
import { serveAsset } from "./serve";

const SITE_FILE = /^\/(?:og\/|(?:sitemap|feed)\.xml$)/;
const STATIC_PATHS = ["/", "/about", "/blog", "/contact"];

function sitemap(posts: PostMeta[]) {
  const entries = [
    ...STATIC_PATHS.map((path) => `<url><loc>${SITE_URL}${path}</loc></url>`),
    ...posts.map(
      ({ slug, date, updated }) =>
        `<url><loc>${SITE_URL}/blog/${slug}</loc><lastmod>${updated ?? date}</lastmod></url>`,
    ),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>
`;
}

const escapeXml = (text: string) =>
  text.replace(/[<>&"']/g, (char) => `&#${char.charCodeAt(0)};`);

function feed(posts: PostMeta[]) {
  const items = posts.map(({ slug, title, description, date }) => {
    const url = `${SITE_URL}/blog/${slug}`;
    return `<item>
<title>${escapeXml(title)}</title>
<link>${url}</link>
<guid isPermaLink="true">${url}</guid>
${description ? `<description>${escapeXml(description)}</description>\n` : ""}<pubDate>${new Date(date).toUTCString()}</pubDate>
</item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>nkoji</title>
<link>${SITE_URL}/blog</link>
<description>つくったものや学んだことの記録。</description>
<language>ja</language>
<atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>
${items.join("\n")}
</channel>
</rss>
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
    [
      "/feed.xml",
      { type: "application/rss+xml", render: async () => feed(posts) },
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
      server.middlewares.use(
        serveAsset(async (pathname) => {
          if (!SITE_FILE.test(pathname)) return null;
          const file = (await listSiteFiles()).get(pathname);
          return file
            ? { type: file.type, content: await file.render() }
            : null;
        }),
      );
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
