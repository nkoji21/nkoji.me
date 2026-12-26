import { isOptedOut } from "./analytics";

export async function recordView(slug: string) {
  if (isOptedOut()) return;

  await fetch(`/api/views/${slug}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
    keepalive: true,
  }).catch(() => {});
}
