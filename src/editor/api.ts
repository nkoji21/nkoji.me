import type { ArticleNode } from "@/lib/blog/article-node";

type SavedPost = { content: string; revision: string };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/__editor/${path}`, init);
  if (!response.ok) {
    const { message }: { message: string } = await response.json();
    throw new Error(message);
  }
  return response.json<T>();
}

export const loadPost = (slug: string) => request<SavedPost>(`posts/${slug}`);

export const savePost = (slug: string, post: SavedPost) =>
  request<Pick<SavedPost, "revision">>(`posts/${slug}`, {
    method: "PUT",
    body: JSON.stringify(post),
  });

export const uploadImage = (slug: string, image: File) =>
  request<{ src: string }>(
    `images/${slug}?name=${encodeURIComponent(image.name)}`,
    { method: "POST", body: image },
  );

export const renderPreview = (source: string) =>
  request<{ nodes: ArticleNode[] }>("preview", {
    method: "POST",
    body: JSON.stringify({ source }),
  });
