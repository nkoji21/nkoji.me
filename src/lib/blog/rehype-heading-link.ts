import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";

const HEADINGS = new Set(["h2", "h3", "h4"]);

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
