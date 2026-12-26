import { expect, test } from "vite-plus/test";

import type { ArticleNode } from "./article-node";
import { compileMarkdown } from "./compile";

type ElementNode = Exclude<ArticleNode, string>;

async function compileOne(markdown: string) {
  const { nodes } = await compileMarkdown(markdown);
  return nodes.filter((node): node is ElementNode => typeof node !== "string");
}

test("動く部品のない段落は HTML のまま渡す", async () => {
  const [paragraph] = await compileOne("**太字**です");
  expect(paragraph).toMatchObject({
    type: "p",
    html: expect.stringContaining("<strong>太字</strong>"),
  });
});

test("本文の改行を保つ", async () => {
  const [paragraph] = await compileOne("一行目\n二行目");
  expect(paragraph.html).toContain("<br>");
});

test("本文に書いた HTML を通さない", async () => {
  const { nodes } = await compileMarkdown(
    '<script>alert(1)</script>\n\n<img src="x" onerror="alert(1)">',
  );
  expect(JSON.stringify(nodes)).not.toMatch(/<script|onerror/);
});

test("クイズの選択肢と正解を部品に渡す", async () => {
  const [quiz] = await compileOne(
    ":::quiz\n問題\n\n- [ ] 違う\n- [x] 正しい\n\n解説\n:::",
  );
  expect(quiz.type).toBe("quiz-block");
  expect(JSON.stringify(quiz)).toMatch(/"correct":"true"/);
});

test("X の URL だけの行を埋め込みにする", async () => {
  const url = "https://x.com/nkoji21/status/1898035995519672824";
  const { nodes } = await compileMarkdown(url);
  expect(JSON.stringify(nodes)).toContain('"type":"tweet-embed"');
});

test("もくじには h2 だけを載せる", async () => {
  const { toc } = await compileMarkdown("## 大きい見出し\n\n### 小さい見出し");
  expect(toc.map(({ text }) => text)).toEqual(["大きい見出し"]);
});
