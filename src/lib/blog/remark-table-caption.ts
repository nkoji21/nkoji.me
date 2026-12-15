import type { Root } from "mdast";
import type { ContainerDirective } from "mdast-util-directive";
import { visit } from "unist-util-visit";

export function remarkTableCaption() {
  return (tree: Root) => {
    visit(tree, "containerDirective", (node: ContainerDirective) => {
      if (node.name !== "table" || node.children.length !== 2) return;

      const [caption, table] = node.children;
      if (caption.type !== "paragraph" || !caption.data?.directiveLabel) return;
      if (table.type !== "table") return;

      caption.data.hName = "figcaption";
      node.data = {
        hName: "figure",
        hProperties: { className: ["table-figure"] },
      };
    });
  };
}
