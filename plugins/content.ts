import path from "node:path";

import { normalizePath, type Plugin } from "vite";

import { getPost } from "../src/lib/blog";
import { compileMarkdown } from "../src/lib/blog/compile";
import { splitPhrases } from "../src/lib/phrases";
import { isWrittenByEditor } from "./own-writes";

const POST = /\/content\/blog\/([^/]+)\.md\?post$/;
const CONTENT_DIR = normalizePath(path.resolve("content/blog"));

export function contentPlugin(): Plugin {
  return {
    name: "nkoji:content",
    enforce: "pre",
    load: {
      filter: { id: POST },
      async handler(id) {
        const slug = POST.exec(id)?.[1] ?? "";
        const post = await getPost(slug);
        if (!post) return "export default null";
        const { body, ...rest } = post;
        const compiled = {
          ...rest,
          titlePhrases: splitPhrases(post.meta.title),
          descriptionPhrases: splitPhrases(post.meta.description ?? ""),
          ...(await compileMarkdown(body)),
        };
        return `export default JSON.parse(${JSON.stringify(JSON.stringify(compiled))})`;
      },
    },
    hotUpdate({ file, modules, server }) {
      if (!file.startsWith(CONTENT_DIR)) return;
      for (const module of modules) {
        this.environment.moduleGraph.invalidateModule(module);
      }
      if (this.environment.name === "client" || isWrittenByEditor(file)) {
        return [];
      }
      server.environments.client.hot.send({ type: "full-reload" });
      return [];
    },
  };
}
