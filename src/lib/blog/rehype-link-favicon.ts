import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";

/** 表示は 1em。高精細な画面でもぼやけないよう、倍の大きさで取る */
const FAVICON_SIZE = 32;

/**
 * 外部サイトへのリンクの左に、そのサイトのアイコンを付ける。
 * アイコンは Google の favicon サービスから、読者のブラウザが取得する。
 * ページ内リンク（#...）と相対リンクには付けない。
 *
 * img にすると本文の画像（PostImage）として扱われてしまうので、
 * 背景画像を持つ span にしている。飾りなので読み上げからは外す。
 */
export function rehypeLinkFavicon() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      if (node.tagName !== "a") return;

      const href = node.properties?.href;
      if (typeof href !== "string") return;

      let url: URL;
      try {
        url = new URL(href);
      } catch {
        return;
      }
      if (url.protocol !== "http:" && url.protocol !== "https:") return;

      const icon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(url.hostname)}&sz=${FAVICON_SIZE}`;

      node.children.unshift({
        type: "element",
        tagName: "span",
        properties: {
          className: ["link-favicon"],
          ariaHidden: "true",
          style: `background-image: url("${icon}")`,
        },
        children: [],
      });
    });
  };
}
