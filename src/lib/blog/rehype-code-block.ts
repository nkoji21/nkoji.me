import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";

export function rehypeCodeBlock() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      if (
        node.tagName === "figure" &&
        ("data-rehype-pretty-code-figure" in node.properties ||
          "dataRehypePrettyCodeFigure" in node.properties)
      ) {
        node.tagName = "code-block";
      }
    });
  };
}
