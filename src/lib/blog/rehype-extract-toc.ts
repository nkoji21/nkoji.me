import type { Element, Root } from "hast";
import { toString as hastToString } from "hast-util-to-string";
import { visit } from "unist-util-visit";
import { splitPhrases } from "@/lib/phrases";

export type TocItem = {
  id: string;
  text: string;
  /** 文節で分けた text。もくじを文節の切れ目でだけ折り返すのに使う */
  phrases: string[];
};

/**
 * rehype-slug が付けた id を使ってもくじを組み立てる。
 * rehype-slug より後に置くこと。
 *
 * h2 だけを拾う。h3 まで入れると節の多い記事で本文の写しになってしまい、
 * 全体像を掴むというもくじの役割を果たさなくなるため。
 */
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
