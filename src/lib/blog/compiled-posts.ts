import type { ArticleNode } from "./article-node";
import type { TocItem } from "./rehype-extract-toc";
import type { PostMeta } from "./schema";

export type CompiledPost = {
  meta: PostMeta;
  newer: PostMeta | null;
  older: PostMeta | null;
  titlePhrases: string[];
  descriptionPhrases: string[];
  nodes: ArticleNode[];
  toc: TocItem[];
};

const modules = import.meta.glob<CompiledPost | null>(
  "/content/blog/[!_]*.md",
  { query: "?post", import: "default" },
);

export async function getCompiledPost(slug: string) {
  return (await modules[`/content/blog/${slug}.md`]?.()) ?? null;
}
