import { globSync, readFileSync } from "node:fs";

import { MarkdownManager } from "@tiptap/markdown";
import { expect, test } from "vite-plus/test";

import { restoreSource, splitFrontmatter } from "./blocks";
import {
  parseBlocks,
  parsePasted,
  richTextExtensions,
  serializeNode,
} from "./document";

const markdown = new MarkdownManager({
  extensions: richTextExtensions,
  markedOptions: { gfm: true, breaks: true },
});

const rewrite = (body: string, edit = (nodes: unknown[]) => nodes) => {
  const blocks = parseBlocks(body, markdown);
  return restoreSource(
    edit(blocks.flatMap(({ nodes }) => nodes)),
    blocks,
    (node) => serializeNode(node as never, markdown),
  );
};

const normalize = (body: string) =>
  `${body.replace(/\n{3,}/g, "\n\n").trim()}\n`;

test.each(globSync("content/blog/[!_]*.md"))(
  "%s を編集せずに保存しても変わらない",
  (file) => {
    const { body } = splitFrontmatter(readFileSync(file, "utf8"));
    expect(normalize(rewrite(body))).toBe(normalize(body));
  },
);

test.each(["vector<int> を使う", "**ではない", "文字の `*` と _強調_"])(
  "外すと意味が変わる記号は残す: %j",
  (text) => {
    const node = { type: "paragraph", content: [{ type: "text", text }] };
    const [parsed] =
      markdown.parse(serializeNode(node, markdown)).content ?? [];
    expect(parsed).toEqual(node);
  },
);

test("足した段落のほかは変わらない", () => {
  const body = "12月~2月\n\n**[文字](https://example.com)**\n";
  const added = {
    type: "paragraph",
    content: [{ type: "text", text: "追記" }],
  };
  expect(rewrite(body, (nodes) => [...nodes, added])).toBe(`${body}\n追記\n`);
});

test.each([
  ":::info\n一行目\n二行目\n:::",
  ":::warn\n一つ目の段落\n\n- 箇条書き\n- もう一つ\n:::",
  ":::alert\n前\n\n```ts\nconst a = 1;\n\nconst b = 2;\n```\n:::",
  "::::info\n:::quiz\n問題\n\n- [x] 正しい\n:::\n::::",
])("編集した囲み %j を同じ Markdown で書き出す", (source) => {
  const [{ nodes }] = parseBlocks(source, markdown);
  expect(nodes).toMatchObject([{ type: "callout" }]);
  expect(serializeNode(nodes[0], markdown)).toBe(source);
});

test.each([
  ["![](/blog/a/b.webp)", ""],
  ["![図の説明](/blog/a/b.webp)", "図の説明"],
  ["![a \\[b\\] \\\\ c](/blog/a/b.webp)", "a [b] \\ c"],
])(
  "画像 %j はキャプションを分けて読み、同じ Markdown で書き出す",
  (source, alt) => {
    const [{ nodes }] = parseBlocks(source, markdown);
    expect(nodes).toEqual([
      { type: "imageBlock", attrs: { src: "/blog/a/b.webp", alt } },
    ]);
    expect(serializeNode(nodes[0], markdown)).toBe(source);
  },
);

test.each(['![a](/b.webp "題名")', "![a\\*b](/b.webp)", "![a](/b.webp) と文"])(
  "キャプションだけを編集できない画像は Markdown のまま扱う: %j",
  (source) => {
    const [{ nodes }] = parseBlocks(source, markdown);
    expect(nodes).toEqual([{ type: "sourceBlock", attrs: { source } }]);
  },
);

test("空の囲みにも書き始める段落がある", () => {
  const [{ nodes }] = parseBlocks(":::info\n:::", markdown);
  expect(nodes[0].content).toEqual([{ type: "paragraph" }]);
});

test.each([":::info[見出し]\n補足\n:::", ":::quiz\n問題\n:::"])(
  "見た目のまま編集できないものは Markdown のまま扱う: %j",
  (source) => {
    const [{ nodes }] = parseBlocks(source, markdown);
    expect(nodes).toEqual([{ type: "sourceBlock", attrs: { source } }]);
  },
);

test.each([
  "**太字**と`コード`",
  "一行目\n二行目",
  "12月~2月",
  "- 一つ\n- 二つ\n  - 入れ子",
  "1. 一つ\n2. 二つ",
  "> 引用",
  "### 小さい見出し",
  "[文字](https://example.com/a?b=c&d=e)",
  "https://example.com/ を見る",
  "a < b && c > d",
  "snake_case_name と 2 * 3 * 4",
])("編集した段落 %j を同じ Markdown で書き出す", (source) => {
  const [node] = markdown.parse(source).content ?? [];
  expect(serializeNode(node, markdown).trim()).toBe(source);
});

const TABLE = ":::table[表の題名]\n| | 値 |\n| --- | --- |\n| 項目 | 1 |\n:::";

test.each(["", "<pre>表</pre>"])(
  "貼り付けた Markdown の表を一つのブロックにする: html=%j",
  (html) => {
    const text = `${TABLE.replaceAll("\n", "\r\n")}\r\n`;
    expect(parsePasted({ text, html }, markdown)).toEqual([
      { type: "sourceBlock", attrs: { source: TABLE } },
    ]);
  },
);

test.each([
  { text: "一行だけ", html: "" },
  { text: "一行目\n二行目", html: "<p>一行目</p><p>二行目</p>" },
  { text: TABLE, html: '<p data-pm-slice="1 1 []">表</p>' },
])("Markdown でない貼り付けはエディタに任せる: %j", (pasted) => {
  expect(parsePasted(pasted, markdown)).toBeNull();
});
