import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";

const FAVICON_SIZE = 32;

export function rehypeExternalLink() {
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

      node.properties.target = "_blank";
      node.properties.rel = ["noopener", "noreferrer"];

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
