import { expect, test } from "vite-plus/test";

import { buildCommentNotice } from "./comment-notice";

test("本文、リンク、消すコマンドを文字だけで送る", () => {
  const notice = buildCommentNotice({
    slug: "yukan",
    title: "記事",
    number: 3,
    authorId: "abcdefgh",
    body: "<b>x</b>",
  });
  expect(Object.keys(notice)).toEqual(["subject", "text"]);
  expect(notice.subject).toBe("コメント 3:「記事」");
  expect(notice.text).toContain("<b>x</b>");
  expect(notice.text).toContain("/blog/yukan#comment-3");
  expect(notice.text).toContain("WHERE slug = 'yukan' AND number = 3");
});
