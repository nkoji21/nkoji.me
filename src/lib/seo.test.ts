import { expect, test } from "vite-plus/test";

import { pageHead } from "./seo";

const post = {
  slug: "example",
  title: "</script><script>alert(1)</script>",
  date: "2026-12-26",
  topic: "GitHub",
  draft: false,
  readingMinutes: 1,
};

test("記事の題名で構造化データの script を閉じられない", () => {
  const { script } = pageHead({
    title: post.title,
    path: "/blog/example",
    article: post,
  });
  const [{ innerHTML }] = script ?? [];
  expect(innerHTML).not.toContain("</script>");
  expect(JSON.parse(innerHTML).headline).toBe(post.title);
});

test("OGP の画像と正規 URL は絶対 URL にする", () => {
  const { link, meta } = pageHead({
    title: post.title,
    path: "/blog/example",
    article: post,
  });
  expect(link[0].href).toBe("https://www.nkoji.me/blog/example");
  expect(meta).toContainEqual({
    property: "og:image",
    content: "https://www.nkoji.me/og/example.png",
  });
});
