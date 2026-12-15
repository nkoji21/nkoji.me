import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";

const HEADINGS = new Set(["h2", "h3", "h4"]);

/**
 * 本文の見出し（h2〜h4）に、リンクをコピーするボタン（heading-link）を足す。
 * ボタンは見出しを基準に左の余白へ出すので、見出しを relative と group にしておく。
 * rehype-slug が付けた id を使うので、それより後に置くこと
 */
export function rehypeHeadingLink() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      if (!HEADINGS.has(node.tagName)) return;

      const id = node.properties.id;
      if (typeof id !== "string") return;

      const className = node.properties.className;
      node.properties.className = [
        ...(Array.isArray(className) ? className : []),
        "group",
        "relative",
      ];
      node.children.push({
        type: "element",
        tagName: "heading-link",
        properties: { id },
        children: [],
      });
    });
  };
}
