import type { Plugin } from "vite";
import {
  describeImage,
  listPublicImages,
  listVariants,
  renderVariant,
} from "../src/lib/images";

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
      server.middlewares.use(async (request, response, next) => {
        const pathname = request.url?.split("?")[0].slice(1);
        if (!pathname?.startsWith("assets/images/")) return next();
        const variant = listPublicImages()
          .flatMap(listVariants)
          .find(({ fileName }) => fileName === pathname);
        if (!variant) return next();
        response.setHeader("content-type", "image/webp");
        response.end(await renderVariant(variant));
      });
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
