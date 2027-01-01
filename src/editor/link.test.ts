import { getSchema } from "@tiptap/core";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { expect, test } from "vite-plus/test";

import { richTextExtensions } from "./document";
import { completePastedLink, toHref } from "./link-markdown";

const schema = getSchema(richTextExtensions);

function paste(before: string, pasted: string, after = "") {
  const text = before + after;
  const state = EditorState.create({
    doc: schema.node("doc", null, [
      schema.node("paragraph", null, text ? [schema.text(text)] : []),
    ]),
    plugins: [completePastedLink()],
  });
  const position = before.length + 1;
  const selected = state.apply(
    state.tr.setSelection(TextSelection.create(state.doc, position)),
  );
  const { doc } = selected.applyTransaction(
    selected.tr.insertText(pasted).setMeta("uiEvent", "paste"),
  ).state;
  return doc.child(0).content.content.map((node) => ({
    text: node.text,
    href: node.marks.find(({ type }) => type.name === "link")?.attrs.href,
  }));
}

const URL = "https://example.com/a_(b)";

test.each([
  ["[文字](", URL, ")"],
  ["[文字]", `(${URL})`, ""],
])("%s に %s を貼るとリンクになる", (before, pasted, after) => {
  expect(paste(`前 ${before}`, pasted, `${after} 後`)).toEqual([
    { text: "前 ", href: undefined },
    { text: "文字", href: URL },
    { text: " 後", href: undefined },
  ]);
});

test.each([
  ["![図](", ")"],
  ["\\[文字](", ")"],
  ["[文字] (", ")"],
])("%s に URL を貼ってもリンクにしない", (before, after) => {
  expect(paste(before, URL, after)).toEqual([
    { text: `${before}${URL}${after}`, href: undefined },
  ]);
});

test("貼った場所から離れた Markdown には触らない", () => {
  const text = `[文字](${URL}) と `;
  expect(paste(text, "追記")).toEqual([
    { text: `${text}追記`, href: undefined },
  ]);
});

test.each([
  [" https://example.com/a ", "https://example.com/a"],
  ["https://example.com/a b", "https://example.com/a%20b"],
  ["https://example.com/a_(b)", "https://example.com/a_(b)"],
  ["https://example.com/a)", "https://example.com/a%29"],
  ["/blog/yukan", "/blog/yukan"],
  ["javascript:alert(1)", null],
  ["", null],
])("リンク先 %j を Markdown に書ける形にする", (text, href) => {
  expect(toHref(text)).toBe(href);
});
