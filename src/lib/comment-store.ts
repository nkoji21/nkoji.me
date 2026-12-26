import { comments } from "@schema";
import { asc, db, eq, sql } from "void/db";

import type { Comment } from "@/lib/comments";

type NewComment = {
  slug: string;
  authorId: string;
  body: string;
  createdAt: number;
};

export async function listComments(slug: string): Promise<Comment[]> {
  const rows = await db
    .select()
    .from(comments)
    .where(eq(comments.slug, slug))
    .orderBy(asc(comments.number));
  return rows.map(({ number, authorId, body, createdAt }) =>
    body === null
      ? { number, deleted: true }
      : { number, deleted: false, authorId, body, createdAt },
  );
}

export async function addComment(comment: NewComment): Promise<number> {
  const [row] = await db
    .insert(comments)
    .values({
      ...comment,
      number: sql`(select coalesce(max(number), 0) + 1 from comments where slug = ${comment.slug})`,
    })
    .returning({ number: comments.number });
  return row.number;
}
