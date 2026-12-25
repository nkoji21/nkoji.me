import { type ComponentType, createElement, type ElementType } from "react";

import { CodeBlock } from "@/components/blog/code-block";
import { HeadingLink } from "@/components/blog/heading-link";
import { PostImage } from "@/components/blog/post-image";
import { Quiz, QuizChoice, QuizExplanation } from "@/components/blog/quiz";
import { TweetEmbed } from "@/components/blog/tweet-embed";
import type { ArticleNode } from "@/lib/blog/article-node";

const COMPONENTS: Record<string, ComponentType<never>> = {
  "tweet-embed": TweetEmbed,
  "heading-link": HeadingLink,
  "code-block": CodeBlock,
  "quiz-block": Quiz,
  "quiz-choice": QuizChoice,
  "quiz-explanation": QuizExplanation,
  img: PostImage,
};

export function ArticleBody({ nodes }: { nodes: ArticleNode[] }) {
  return nodes.map((node, index) => {
    if (typeof node === "string") return node;
    const type = (COMPONENTS[node.type] ?? node.type) as ElementType;
    const props = { ...node.props, key: index };
    if (node.html) {
      return createElement(type, {
        ...props,
        dangerouslySetInnerHTML: { __html: node.html },
      });
    }
    return node.children?.length
      ? createElement(type, props, <ArticleBody nodes={node.children} />)
      : createElement(type, props);
  });
}
