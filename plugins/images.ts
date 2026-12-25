import type { Plugin } from "vite";

import {
  describeImage,
  listPublicImages,
  listVariants,
  renderVariant,
} from "../src/lib/images";
import { serveAsset } from "./serve";

const PREFIX = "virtual:image/";
const RESOLVED_PREFIX = `\0${PREFIX}`;

export function imagesPlugin(): Plugin {
  return {
    name: "nkoji:images",
    resolveId(id) {
      if (id.startsWith(PREFIX)) return `\0${id}`;
    },
    load(id) {
      if (!id.startsWith(RESOLVED_PREFIX)) return;
      const image = describeImage(`/${id.slice(RESOLVED_PREFIX.length)}`);
      return `export default ${JSON.stringify(image)}`;
    },
    configureServer(server) {
      server.middlewares.use(
        serveAsset(async (pathname) => {
          if (!pathname.startsWith("/assets/images/")) return null;
          const variant = listPublicImages()
            .flatMap(listVariants)
            .find(({ fileName }) => `/${fileName}` === pathname);
          if (!variant) return null;
          return { type: "image/webp", content: await renderVariant(variant) };
        }),
      );
    },
    async generateBundle() {
      if (this.environment.name !== "client") return;
      await Promise.all(
        listPublicImages()
          .flatMap(listVariants)
          .map(async (variant) => {
            this.emitFile({
              type: "asset",
              fileName: variant.fileName,
              source: await renderVariant(variant),
            });
          }),
      );
    },
  };
}
