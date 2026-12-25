import { likes } from "@schema";
import { defineHandler } from "void";
import { db, eq, sql } from "void/db";

import { data as posts } from "@/lib/blog/posts.data";
import { parseLikeCount } from "@/lib/likes";

const publishedSlugs = new Set(posts.map(({ slug }) => slug));

const toPublishedSlug = (slug = "") => (publishedSlugs.has(slug) ? slug : null);

export const GET = defineHandler(async (c) => {
  const slug = toPublishedSlug(c.req.param("slug"));
  if (!slug) return c.notFound();

  const [row] = await db.select().from(likes).where(eq(likes.slug, slug));
  return c.json({ count: row?.count ?? 0 });
});

export const POST = defineHandler(async (c) => {
  const slug = toPublishedSlug(c.req.param("slug"));
  if (!slug) return c.notFound();

  if (!c.req.header("content-type")?.startsWith("application/json")) {
    return c.json({ error: "Unsupported media type" }, 415);
  }

  const { success } = await c.env.LIKE_LIMITER.limit({
    key: c.req.header("cf-connecting-ip") ?? "local",
  });
  if (!success) return c.json({ error: "Too many requests" }, 429);

  const count = parseLikeCount(await c.req.json().catch(() => null));
  if (count === null) return c.json({ error: "Invalid count" }, 400);

  const [row] = await db
    .insert(likes)
    .values({ slug, count })
    .onConflictDoUpdate({
      target: likes.slug,
      set: { count: sql`${likes.count} + ${count}` },
    })
    .returning();
  return c.json({ count: row.count });
});
