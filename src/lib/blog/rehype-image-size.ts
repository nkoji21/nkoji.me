import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";

import { describeImageInDraft } from "../images";

export function rehypeImageSize() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      if (node.tagName !== "img") return;

      const src = node.properties?.src;
      if (typeof src !== "string" || !src.startsWith("/")) return;

      Object.assign(node.properties, describeImageInDraft(src));
    });
  };
}
