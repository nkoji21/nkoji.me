import type { Root } from "hast";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeSlug from "rehype-slug";
import remarkBreaks from "remark-breaks";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { CodeBlock } from "@/components/blog/code-block";
import { HeadingLink } from "@/components/blog/heading-link";
import { PostImage } from "@/components/blog/post-image";
import { Quiz, QuizChoice, QuizExplanation } from "@/components/blog/quiz";
import { TweetEmbed } from "@/components/blog/tweet-embed";
import { rehypeCodeBlock } from "./rehype-code-block";
import { rehypeExternalLink } from "./rehype-external-link";
import { rehypeExtractToc, type TocItem } from "./rehype-extract-toc";
import { rehypeFigure } from "./rehype-figure";
import { rehypeHeadingLink } from "./rehype-heading-link";
import { rehypeImageSize } from "./rehype-image-size";
import { rehypePhrases } from "./rehype-phrases";
import { rehypeTableScroll } from "./rehype-table-scroll";
import { remarkCallout } from "./remark-callout";
import { remarkQuiz } from "./remark-quiz";
import { remarkTableCaption } from "./remark-table-caption";
import { remarkTweet } from "./remark-tweet";

export async function renderMarkdown(body: string) {
  const toc: TocItem[] = [];

  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkDirective)
    .use(remarkQuiz)
    .use(remarkTableCaption)
    .use(remarkCallout)
    .use(remarkBreaks)
    .use(remarkTweet)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeExtractToc, toc)
    .use(rehypePhrases)
    .use(rehypeImageSize)
    .use(rehypeFigure)
    .use(rehypeTableScroll)
    .use(rehypeExternalLink)
    .use(rehypeHeadingLink)
    .use(rehypePrettyCode, {
      theme: "github-dark-dimmed",
      keepBackground: false,
      defaultLang: "plaintext",
    })
    .use(rehypeCodeBlock);

  const tree = (await processor.run(processor.parse(body), body)) as Root;
  const content = toJsxRuntime(tree, {
    Fragment,
    jsx,
    jsxs,
    components: {
      "tweet-embed": TweetEmbed,
      "heading-link": HeadingLink,
      "code-block": CodeBlock,
      "quiz-block": Quiz,
      "quiz-choice": QuizChoice,
      "quiz-explanation": QuizExplanation,
      img: PostImage,
    } as never,
  });

  return { content, toc };
}
