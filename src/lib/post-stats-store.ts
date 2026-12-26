import { comments, likes, views } from "@schema";
import { count, db, sql } from "void/db";

import type { PostStat } from "./post-stats";

export async function listPostStats(
  slugs: string[],
): Promise<Record<string, PostStat>> {
  const [likeRows, commentRows, viewRows] = await Promise.all([
    db.select().from(likes),
    db
      .select({ slug: comments.slug, count: count() })
      .from(comments)
      .groupBy(comments.slug),
    db.select().from(views),
  ]);
  const likesBySlug = new Map(likeRows.map((row) => [row.slug, row.count]));
  const commentsBySlug = new Map(
    commentRows.map((row) => [row.slug, row.count]),
  );
  const viewsBySlug = new Map(viewRows.map((row) => [row.slug, row.count]));
  return Object.fromEntries(
    slugs.map((slug) => [
      slug,
      {
        likes: likesBySlug.get(slug) ?? 0,
        comments: commentsBySlug.get(slug) ?? 0,
        views: viewsBySlug.get(slug) ?? 0,
      },
    ]),
  );
}

export async function addView(slug: string) {
  await db
    .insert(views)
    .values({ slug, count: 1 })
    .onConflictDoUpdate({
      target: views.slug,
      set: { count: sql`${views.count} + 1` },
    });
}
