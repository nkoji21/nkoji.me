import type { Element, Root } from "hast";
import { toString as hastToString } from "hast-util-to-string";
import { visit } from "unist-util-visit";
import { splitPhrases } from "@/lib/phrases";

export type TocItem = {
  id: string;
  text: string;
  phrases: string[];
};

export function rehypeExtractToc(toc: TocItem[]) {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      if (node.tagName !== "h2") return;

      const id = node.properties?.id;
      if (typeof id !== "string") return;

      const text = hastToString(node);
      toc.push({ id, text, phrases: splitPhrases(text) });
    });
  };
}
