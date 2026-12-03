import type { Element, ElementContent, Root } from "hast";
import { SKIP, visit } from "unist-util-visit";
import { splitPhrases } from "@/lib/phrases";

/** 文節の切れ目を入れる要素。中の文字すべてが対象になる */
const TARGETS = new Set(["h2", "h3"]);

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
 * 本文の見出しを、文節の切れ目でだけ折り返すようにする（BudouX + 禁則）。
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
