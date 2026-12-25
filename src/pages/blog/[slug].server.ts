import { defineHandler, defineHead } from "void";
import { type CompiledPost, getCompiledPost } from "@/lib/blog/compiled-posts";
import { data as posts } from "@/lib/blog/posts.data";
import { pageHead } from "@/lib/seo";

export function getPrerenderPaths() {
  return posts.map(({ slug }) => ({ slug }));
}

export const loader = defineHandler(async (c) => {
  const post = await getCompiledPost(c.req.param("slug") ?? "");
  if (!post) return c.notFound();
  return { post };
});

export const head = defineHead<{ post: CompiledPost }>(
  (_c, { post: { meta } }) =>
    pageHead({
      title: meta.title,
      description: meta.description,
      path: `/blog/${meta.slug}`,
      article: { slug: meta.slug, publishedTime: meta.date },
    }),
);
