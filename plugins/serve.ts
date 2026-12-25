import type { Connect } from "vite";

type Asset = { type: string; content: string | Uint8Array };

export function serveAsset(
  findAsset: (pathname: string) => Promise<Asset | null>,
): Connect.NextHandleFunction {
  return (request, response, next) => {
    findAsset(request.url?.split("?")[0] ?? "").then((asset) => {
      if (!asset) return next();
      response.setHeader("content-type", asset.type);
      response.end(asset.content);
    }, next);
  };
}
