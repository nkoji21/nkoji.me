import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";

export function rehypeFigure() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "p" || !parent || index === undefined) return;

      const children = node.children.filter(
        (c) => !(c.type === "text" && c.value.trim() === ""),
      );
      if (children.length !== 1) return;

      const [img] = children;
      if (img.type !== "element" || img.tagName !== "img") return;

      const alt =
        typeof img.properties?.alt === "string" ? img.properties.alt : "";

      parent.children[index] = {
        type: "element",
        tagName: "figure",
        properties: { className: ["image-figure"] },
        children: alt
          ? [
              img,
              {
                type: "element",
                tagName: "figcaption",
                properties: {},
                children: [{ type: "text", value: alt }],
              },
            ]
          : [img],
      };
    });
  };
}
