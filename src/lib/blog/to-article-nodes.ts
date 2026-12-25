import type { Element, Nodes } from "hast";
import { toHtml } from "hast-util-to-html";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";

import type { ArticleNode } from "./article-node";

const INTERACTIVE_TAGS = new Set([
  "tweet-embed",
  "heading-link",
  "code-block",
  "quiz-block",
  "quiz-choice",
  "quiz-explanation",
  "img",
]);

function isInteractive(node: Nodes): boolean {
  if (node.type !== "element") return false;
  return (
    INTERACTIVE_TAGS.has(node.tagName) || node.children.some(isInteractive)
  );
}

const toPropsOnly = (_type: unknown, props: Record<string, unknown>) => props;

function toReactProps(node: Element) {
  return toJsxRuntime({ ...node, children: [] }, {
    Fragment: "fragment",
    jsx: toPropsOnly,
    jsxs: toPropsOnly,
  } as never) as unknown as Record<string, unknown>;
}

export function toArticleNodes(nodes: Nodes[]): ArticleNode[] {
  return nodes.flatMap((node): ArticleNode[] => {
    if (node.type === "text") return [node.value];
    if (node.type !== "element") return [];

    const base = { type: node.tagName, props: toReactProps(node) };
    return isInteractive(node)
      ? [{ ...base, children: toArticleNodes(node.children) }]
      : [{ ...base, html: toHtml(node.children) }];
  });
}
