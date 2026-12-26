import { defineHandler } from "void";

import { data as posts } from "@/lib/blog/posts.data";
import { listPostStats } from "@/lib/post-stats-store";

const slugs = posts.map(({ slug }) => slug);

export const GET = defineHandler(async (c) => {
  c.header("cache-control", "no-store");
  return c.json({ stats: await listPostStats(slugs) });
});
