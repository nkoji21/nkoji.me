import type { Element, ElementContent, Root } from "hast";
import { SKIP, visit } from "unist-util-visit";
import { splitPhrases } from "@/lib/phrases";

/** 文節の切れ目を入れる要素。中の文字すべてが対象になる */
const TARGETS = new Set(["p", "li", "h2", "h3", "th", "td", "figcaption"]);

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
 * このブログは 1 文ごとに改行するので、行末はもともと揃っておらず、
 * 文節で折り返しても右端の見た目はほとんど変わらない。
 */
export function rehypePhrases() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      if (UNTOUCHED.has(node.tagName)) return SKIP;
      if (!TARGETS.has(node.tagName)) return;

      splitChildren(node);
      const className = node.properties.className;
      node.properties.className = [
        ...(Array.isArray(className) ? className : []),
        "break-keep",
        "wrap-anywhere",
      ];
      // 中はもう分けたので、入れ子の li や p をもう一度分けない
      return SKIP;
    });
  };
}
