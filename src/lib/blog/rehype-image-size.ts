import { readFileSync } from "node:fs";
import path from "node:path";
import type { Element, Root } from "hast";
import { imageSize } from "image-size";
import { visit } from "unist-util-visit";

const PUBLIC_DIR = path.join(process.cwd(), "public");

export function rehypeImageSize() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      if (node.tagName !== "img") return;

      const src = node.properties?.src;
      if (typeof src !== "string" || !src.startsWith("/")) return;

      try {
        const { width, height } = imageSize(
          readFileSync(path.join(PUBLIC_DIR, src)),
        );
        node.properties.width = width;
        node.properties.height = height;
      } catch {}
    });
  };
}
