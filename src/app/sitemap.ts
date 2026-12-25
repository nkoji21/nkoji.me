import type { MetadataRoute } from "next";
import { getAllPostMeta } from "@/lib/blog";
import { SITE_URL } from "@/lib/site";

const STATIC_PATHS = ["/", "/about", "/blog", "/contact"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getAllPostMeta();

  return [
    ...STATIC_PATHS.map((path) => ({ url: `${SITE_URL}${path}` })),
    ...posts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: post.date,
    })),
  ];
}
