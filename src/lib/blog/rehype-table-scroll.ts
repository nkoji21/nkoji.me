import type { Element, Root } from "hast";
import { SKIP, visit } from "unist-util-visit";

/**
 * 表を div で包み、表だけを横にスクロールできるようにする。
 * table 自体に overflow を付けると列の幅が中身に縮んでしまうので、外側で受ける。
 */
export function rehypeTableScroll() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "table" || !parent || index === undefined) return;

      parent.children[index] = {
        type: "element",
        tagName: "div",
        properties: { className: ["table-scroll"] },
        children: [node],
      };
      return SKIP;
    });
  };
}
