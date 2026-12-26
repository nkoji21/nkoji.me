import { globSync, readFileSync } from "node:fs";

import { expect, test } from "vite-plus/test";

import {
  isRichBlock,
  restoreSource,
  splitBlocks,
  splitFrontmatter,
} from "./blocks";

test.each(globSync("content/blog/[!_]*.md"))(
  "%s を段落に分けてつなぎ直すと元に戻る",
  (file) => {
    const { body } = splitFrontmatter(readFileSync(file, "utf8"));
    const blankLinesMerged = `${body.replace(/\n{3,}/g, "\n\n").trim()}\n`;
    const rejoined = `${splitBlocks(body).join("\n\n")}\n`;
    expect(rejoined.replace(/\n{3,}/g, "\n\n")).toBe(blankLinesMerged);
  },
);

test("囲みとコードの中の空行では分けない", () => {
  const quiz = ":::quiz\n問題\n\n- [x] 正しい\n:::";
  const code = "```ts\nconst a = 1;\n\nconst b = 2;\n```";
  expect(splitBlocks(`前\n\n${quiz}\n\n${code}\n\n後`)).toEqual([
    "前",
    quiz,
    code,
    "後",
  ]);
});

test.each([
  ["段落", true],
  ["## 見出し", true],
  ["- 箇条書き", true],
  [":::info\n補足\n:::", false],
  ["```ts\n```", false],
  ["| a | b |\n| - | - |", false],
  ["![図](/blog/x.webp)", false],
  ["https://x.com/nkoji21/status/1", false],
])("%s を見た目のまま編集できるか: %s", (block, expected) => {
  expect(isRichBlock(block)).toBe(expected);
});

test("変えていない段落は元の文字のまま書き戻す", () => {
  const originals = [
    { source: "12月~2月", nodes: [{ id: 1 }] },
    { source: "**[a](b)**", nodes: [{ id: 2 }, { id: 3 }] },
  ];
  const markdown = restoreSource(
    [{ id: 1 }, { id: 9 }, { id: 2 }, { id: 3 }],
    originals,
    () => "新しい段落",
  );
  expect(markdown).toBe("12月~2月\n\n新しい段落\n\n**[a](b)**\n");
});
