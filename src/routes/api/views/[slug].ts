import { isbot } from "isbot";
import { defineHandler } from "void";

import { data as posts } from "@/lib/blog/posts.data";
import { addView } from "@/lib/post-stats-store";

const publishedSlugs = new Set(posts.map(({ slug }) => slug));

export const POST = defineHandler(async (c) => {
  const slug = c.req.param("slug") ?? "";
  if (!publishedSlugs.has(slug)) return c.notFound();

  if (!c.req.header("content-type")?.startsWith("application/json")) {
    return c.json({ error: "Unsupported media type" }, 415);
  }

  if (isbot(c.req.header("user-agent"))) return c.body(null, 204);

  const { success } = await c.env.VIEW_LIMITER.limit({
    key: c.req.header("cf-connecting-ip") ?? "local",
  });
  if (!success) return c.json({ error: "Too many requests" }, 429);

  await addView(slug);
  return c.body(null, 204);
});
