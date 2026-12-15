import type { Element, ElementContent, Root } from "hast";
import { SKIP, visit } from "unist-util-visit";
import { splitPhrases } from "@/lib/phrases";

/** 見出し。短いので、どの幅でも文節の切れ目でだけ折り返す */
const HEADINGS = new Set(["h2", "h3", "h4"]);

/**
 * 段落など。1 行が 28 字ほどのモバイルで文節でしか折り返せないと、
 * 行末の空きが目立ち行も増えたので、本文の幅が広い md 以上だけにする
 */
const BLOCKS = new Set(["p", "li", "figcaption"]);

/** 表のセル。モバイルでは列を文節より狭くせず、入りきらない分は横に流す */
const CELLS = new Set(["th", "td"]);

/** 中の文字を分けない要素。コードは 1 文字ずつ意味があり、文節で区切れない */
const UNTOUCHED = new Set(["code", "pre", "kbd", "samp", "svg", "math"]);

const WBR: Element = {
  type: "element",
  tagName: "wbr",
  properties: {},
  children: [],
};

/** 文字を文節に分け、切れ目に <wbr> を挟む */
function toPhraseNodes(value: string): ElementContent[] {
  return splitPhrases(value).flatMap((phrase, i) => [
    ...(i > 0 ? [{ ...WBR }] : []),
    { type: "text" as const, value: phrase },
  ]);
}

function splitChildren(node: Element) {
  node.children = node.children.flatMap((child) => {
    if (child.type === "text") return toPhraseNodes(child.value);
    if (child.type === "element" && !UNTOUCHED.has(child.tagName)) {
      splitChildren(child);
    }
    return [child];
  });
}

/**
 * 本文を、文節の切れ目でだけ折り返すようにする（BudouX + 禁則）。
 * 「〜変わりま / せん。」のように、文の途中の数文字だけが次の行に落ちるのを防ぐ。
 * 切れ目の <wbr> はどの幅でも入れ、keep-all を効かせる幅だけを要素ごとに分ける。
 * keep-all が効いていない幅では <wbr> は折り返しの候補が増えるだけで、見た目は変わらない
 */
export function rehypePhrases() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      if (UNTOUCHED.has(node.tagName)) return SKIP;
      const isHeading = HEADINGS.has(node.tagName);
      const isCell = CELLS.has(node.tagName);
      if (!isHeading && !isCell && !BLOCKS.has(node.tagName)) return;

      splitChildren(node);
      const className = node.properties.className;
      node.properties.className = [
        ...(Array.isArray(className) ? className : []),
        isHeading || isCell ? "break-keep" : "md:break-keep",
        isCell ? "md:wrap-anywhere" : "wrap-anywhere",
      ];
      // 中はもう分けたので、入れ子の li や p をもう一度分けない
      return SKIP;
    });
  };
}
