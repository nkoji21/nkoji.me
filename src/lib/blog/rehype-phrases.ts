import type { Element, ElementContent, Root } from "hast";
import { SKIP, visit } from "unist-util-visit";
import { splitPhrases } from "@/lib/phrases";

const HEADINGS = new Set(["h2", "h3", "h4"]);

const BLOCKS = new Set(["p", "li", "figcaption"]);

const CELLS = new Set(["th", "td"]);

const UNTOUCHED = new Set(["code", "pre", "kbd", "samp", "svg", "math"]);

const WBR: Element = {
  type: "element",
  tagName: "wbr",
  properties: {},
  children: [],
};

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
      return SKIP;
    });
  };
}
