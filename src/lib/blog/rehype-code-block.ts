import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";

/**
 * rehype-pretty-code が作るコードブロックの figure を、
 * 折り返しとコピーのボタンを持つ code-block（CodeBlock）に差し替える。
 * rehype-pretty-code より後に置くこと
 */
export function rehypeCodeBlock() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      // rehype-pretty-code は属性名をそのまま（data-…）のキーで付けている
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
