import { type Extensions, type JSONContent, markInputRule } from "@tiptap/core";
import { Bold } from "@tiptap/extension-bold";
import { HardBreak } from "@tiptap/extension-hard-break";
import { Link } from "@tiptap/extension-link";
import { Markdown, type MarkdownManager } from "@tiptap/markdown";
import { StarterKit } from "@tiptap/starter-kit";

import {
  isRichBlock,
  parseCallout,
  parseImage,
  type SourceBlock,
  splitBlocks,
  toCallout,
  toImage,
} from "./blocks";

const BoldInJapanese = Bold.extend({
  addInputRules() {
    return [
      markInputRule({ find: /(\*\*([^*\s][^*]*)\*\*)$/, type: this.type }),
    ];
  },
});

const PlainHardBreak = HardBreak.extend({ renderMarkdown: () => "\n" });

const LinkWithoutHref = Link.extend({
  parseHTML() {
    return [
      ...(this.parent?.() ?? []),
      {
        tag: "a[data-href]",
        getAttrs: (element) => ({ href: element.dataset.href }),
      },
    ];
  },
});

export const richTextExtensions: Extensions = [
  StarterKit.configure({
    bold: false,
    hardBreak: false,
    link: false,
    underline: false,
    codeBlock: false,
    heading: { levels: [2, 3, 4] },
  }),
  BoldInJapanese,
  PlainHardBreak,
  LinkWithoutHref.configure({
    openOnClick: false,
    autolink: false,
    markdownLinks: true,
  }),
  Markdown.configure({ markedOptions: { gfm: true, breaks: true } }),
];

function toNodes(source: string, markdown: MarkdownManager): JSONContent[] {
  const callout = parseCallout(source);
  if (callout) {
    const content = splitBlocks(callout.body).flatMap((block) =>
      toNodes(block, markdown),
    );
    return [
      {
        type: "callout",
        attrs: { name: callout.name },
        content: content.length > 0 ? content : [{ type: "paragraph" }],
      },
    ];
  }
  const image = parseImage(source);
  if (image) return [{ type: "imageBlock", attrs: image }];
  if (isRichBlock(source)) return markdown.parse(source).content ?? [];
  return [{ type: "sourceBlock", attrs: { source } }];
}

export function parseBlocks(
  body: string,
  markdown: MarkdownManager,
): (SourceBlock & { nodes: JSONContent[] })[] {
  return splitBlocks(body).map((source) => ({
    source,
    nodes: toNodes(source, markdown),
  }));
}

const MARKDOWN_BLOCK = /^(?::{3,}\w|```|\|.*\|[ \t]*$)/m;

type Pasted = { text: string; html: string };

export function parsePasted(
  { text, html }: Pasted,
  markdown: MarkdownManager,
): JSONContent[] | null {
  const source = text.replace(/\r\n?/g, "\n").trim();
  if (!source.includes("\n") || html.includes("data-pm-slice")) return null;
  if (html && !MARKDOWN_BLOCK.test(source)) return null;
  return parseBlocks(source, markdown).flatMap(({ nodes }) => nodes);
}

const SIMPLIFICATIONS: ((source: string) => string)[] = [
  (source) => source.replace(/\[(https?:\/\/[^\]\s]+)\]\(\1\)/g, "$1"),
  (source) => source.replaceAll("&lt;", "<").replaceAll("&gt;", ">"),
  (source) => source.replaceAll("&amp;", "&"),
  (source) => source.replaceAll("\\~", "~"),
  (source) => source.replaceAll("\\_", "_"),
  (source) => source.replaceAll("\\*", "*"),
  (source) => source.replace(/\\([[\]`])/g, "$1"),
];

export function serializeNode(
  node: JSONContent,
  markdown: MarkdownManager,
): string {
  if (node.type === "sourceBlock") return node.attrs?.source ?? "";
  if (node.type === "imageBlock") {
    return toImage(node.attrs?.src, node.attrs?.alt ?? "");
  }
  if (node.type === "callout") {
    const body = (node.content ?? [])
      .map((child) => serializeNode(child, markdown).trim())
      .filter(Boolean)
      .join("\n\n");
    return toCallout(node.attrs?.name, body);
  }

  const escaped = markdown.serialize({ type: "doc", content: [node] });
  const meaning = JSON.stringify(markdown.parse(escaped));
  return SIMPLIFICATIONS.reduce((source, simplify) => {
    const candidate = simplify(source);
    const isSame = JSON.stringify(markdown.parse(candidate)) === meaning;
    return isSame ? candidate : source;
  }, escaped);
}
