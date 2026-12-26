import type { Comment } from "@/lib/comments";

export type PostFailure = "tooMany" | "notVerified" | "failed";

type PostResult =
  | { ok: true; comments: Comment[] }
  | { ok: false; failure: PostFailure };

const toUrl = (slug: string) => `/api/comments/${slug}`;

export async function fetchComments(slug: string): Promise<Comment[]> {
  const response = await fetch(toUrl(slug));
  if (!response.ok) throw new Error(`${toUrl(slug)} ${response.status}`);
  const { comments }: { comments: Comment[] } = await response.json();
  return comments;
}

export async function postComment(
  slug: string,
  body: string,
  token: string,
): Promise<PostResult> {
  const response = await fetch(toUrl(slug), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ body, token }),
  });
  if (response.status === 429) return { ok: false, failure: "tooMany" };
  if (response.status === 403) return { ok: false, failure: "notVerified" };
  if (!response.ok) return { ok: false, failure: "failed" };
  const { comments }: { comments: Comment[] } = await response.json();
  return { ok: true, comments };
}
