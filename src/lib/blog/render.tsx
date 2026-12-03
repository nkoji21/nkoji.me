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
import { PostImage } from "@/components/blog/post-image";
import { TweetEmbed } from "@/components/blog/tweet-embed";
import { rehypeExtractToc, type TocItem } from "./rehype-extract-toc";
import { rehypeFigure } from "./rehype-figure";
import { rehypeImageSize } from "./rehype-image-size";
import { rehypeTableScroll } from "./rehype-table-scroll";
import { remarkCallout } from "./remark-callout";
import { remarkTweet } from "./remark-tweet";

export async function renderMarkdown(body: string) {
  const toc: TocItem[] = [];

  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkDirective)
    // 戻した文字の改行も remark-breaks に拾わせたいので、それより前に置く
    .use(remarkCallout)
    // note から移してきた記事は改行が意図的なので保つ
    .use(remarkBreaks)
    .use(remarkTweet)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeExtractToc, toc)
    .use(rehypeImageSize)
    .use(rehypeFigure)
    .use(rehypeTableScroll)
    .use(rehypePrettyCode, {
      theme: "github-dark-dimmed",
      // 背景はサイトのトークン（--color-code-surface）に合わせる
      keepBackground: false,
      defaultLang: "plaintext",
    });

  // remark-callout が元の Markdown を読めるよう、run にも本文を渡す
  const tree = (await processor.run(processor.parse(body), body)) as Root;
  const content = toJsxRuntime(tree, {
    Fragment,
    jsx,
    jsxs,
    components: { "tweet-embed": TweetEmbed, img: PostImage } as never,
  });

  return { content, toc };
}
