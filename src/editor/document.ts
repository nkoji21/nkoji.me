import { type Extensions, type JSONContent, markInputRule } from "@tiptap/core";
import { Bold } from "@tiptap/extension-bold";
import { HardBreak } from "@tiptap/extension-hard-break";
import { Link } from "@tiptap/extension-link";
import { Markdown, type MarkdownManager } from "@tiptap/markdown";
import { StarterKit } from "@tiptap/starter-kit";

import { isRichBlock, type SourceBlock, splitBlocks } from "./blocks";

const BoldInJapanese = Bold.extend({
  addInputRules() {
    return [
      markInputRule({ find: /(\*\*([^*\s][^*]*)\*\*)$/, type: this.type }),
    ];
  },
});

const PlainHardBreak = HardBreak.extend({ renderMarkdown: () => "\n" });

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
  Link.configure({ openOnClick: false, autolink: false }),
  Markdown.configure({ markedOptions: { gfm: true, breaks: true } }),
];

export function parseBlocks(
  body: string,
  markdown: MarkdownManager,
): (SourceBlock & { nodes: JSONContent[] })[] {
  return splitBlocks(body).map((source) => ({
    source,
    nodes: isRichBlock(source)
      ? (markdown.parse(source).content ?? [])
      : [{ type: "sourceBlock", attrs: { source } }],
  }));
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

export function serializeNode(node: JSONContent, markdown: MarkdownManager) {
  const escaped = markdown.serialize({ type: "doc", content: [node] });
  const meaning = JSON.stringify(markdown.parse(escaped));
  return SIMPLIFICATIONS.reduce((source, simplify) => {
    const candidate = simplify(source);
    const isSame = JSON.stringify(markdown.parse(candidate)) === meaning;
    return isSame ? candidate : source;
  }, escaped);
}
