import { defineHandler, waitUntil } from "void";
import { env } from "void/env";

import { data as posts } from "@/lib/blog/posts.data";
import { toAuthorId } from "@/lib/comment-author-id";
import { buildCommentNotice } from "@/lib/comment-notice";
import { addComment, listComments } from "@/lib/comment-store";
import { parseCommentRequest } from "@/lib/comments";
import { verifyTurnstile } from "@/lib/turnstile-verify";

const NOTICE_FROM = { email: "comment@nkoji.me", name: "nkoji.me" };

const titles = new Map(posts.map(({ slug, title }) => [slug, title]));

export const GET = defineHandler(async (c) => {
  const slug = c.req.param("slug") ?? "";
  if (!titles.has(slug)) return c.notFound();

  c.header("cache-control", "no-store");
  return c.json({ comments: await listComments(slug) });
});

export const POST = defineHandler(async (c) => {
  const slug = c.req.param("slug") ?? "";
  const title = titles.get(slug);
  if (title === undefined) return c.notFound();

  if (!c.req.header("content-type")?.startsWith("application/json")) {
    return c.json({ error: "Unsupported media type" }, 415);
  }

  const { COMMENT_ID_SECRET, COMMENT_NOTIFY_TO, TURNSTILE_SECRET_KEY } = env;
  if (!COMMENT_ID_SECRET || !COMMENT_NOTIFY_TO || !TURNSTILE_SECRET_KEY) {
    return c.json({ error: "Comments are not configured" }, 503);
  }

  const ip = c.req.header("cf-connecting-ip");
  const { success } = await c.env.COMMENT_LIMITER.limit({ key: ip ?? "local" });
  if (!success) return c.json({ error: "Too many requests" }, 429);

  const request = parseCommentRequest(await c.req.json().catch(() => null));
  if (!request) return c.json({ error: "Invalid comment" }, 400);

  const { body, token } = request;
  const secret = TURNSTILE_SECRET_KEY;
  if (!(await verifyTurnstile({ token, ip, secret }))) {
    return c.json({ error: "Verification failed" }, 403);
  }

  const createdAt = Date.now();
  const authorId = await toAuthorId(
    ip ?? "local",
    createdAt,
    COMMENT_ID_SECRET,
  );
  const number = await addComment({ slug, authorId, body, createdAt });

  waitUntil(
    c.env.COMMENT_MAILER.send({
      from: NOTICE_FROM,
      to: COMMENT_NOTIFY_TO,
      ...buildCommentNotice({ slug, title, number, authorId, body }),
    }),
  );

  return c.json({ comments: await listComments(slug) }, 201);
});
