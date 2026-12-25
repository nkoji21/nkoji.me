import type { List, Root, RootContent } from "mdast";
import type { ContainerDirective } from "mdast-util-directive";
import { visit } from "unist-util-visit";

export function remarkQuiz() {
  return (tree: Root) => {
    visit(tree, "containerDirective", (node: ContainerDirective) => {
      if (node.name !== "quiz") return;

      const listIndex = node.children.findIndex((c) => c.type === "list");
      if (listIndex === -1) return;

      const choices = node.children[listIndex] as List;
      choices.data = { hProperties: { className: ["quiz-choices"] } };
      choices.children.forEach((item, index) => {
        item.data = {
          hName: "quiz-choice",
          hProperties: {
            index: String(index),
            correct: String(item.checked === true),
          },
        };
        item.checked = null;
      });

      node.data = { hName: "quiz-block" };
      node.children = [
        wrap(node.children.slice(0, listIndex), "div", "quiz-question"),
        choices,
        wrap(node.children.slice(listIndex + 1), "quiz-explanation"),
      ];
    });
  };
}

function wrap(
  children: RootContent[],
  hName: string,
  className?: string,
): ContainerDirective {
  return {
    type: "containerDirective",
    name: "quiz-part",
    attributes: {},
    children: children as ContainerDirective["children"],
    data: {
      hName,
      hProperties: className ? { className: [className] } : {},
    },
  };
}
