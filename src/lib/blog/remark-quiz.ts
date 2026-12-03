import type { List, Root, RootContent } from "mdast";
import type { ContainerDirective } from "mdast-util-directive";
import { visit } from "unist-util-visit";

/**
 * :::quiz で囲んだ部分を、押して答えられる問題にする。
 *
 * - 選択肢の箇条書きより前: 問題文
 * - チェックリストの箇条書き: 選択肢。[x] が正解、[ ] が不正解
 * - 箇条書きより後: 答えたあとに出す解説
 *
 * remark-directive より後、remark-callout より前に置くこと。
 * 選択肢の箇条書きがなければ問題にせず、remark-callout が元の文字に戻す。
 */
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
        // チェックボックスは描かず、ボタンとして見せる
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

/** 複数の段落などを 1 つの要素で包む。remark-callout には囲みとして扱わせない */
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
