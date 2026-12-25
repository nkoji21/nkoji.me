import { readFileSync } from "node:fs";
import path from "node:path";
import { imageSize } from "image-size";
import { size as OG_SIZE } from "@/app/blog/[slug]/opengraph-image";
import { getPostMeta } from "@/lib/blog";
import {
  type Activity,
  SPEAKERDECK_COVER_DIR,
  speakerDeckSlug,
} from "./activities";

export type ActivityImage = { src: string; width: number; height: number };

const PUBLIC_DIR = path.join(process.cwd(), "public");

function measure(src: string): ActivityImage {
  const { width, height } = imageSize(readFileSync(path.join(PUBLIC_DIR, src)));
  return { src, width, height };
}

export async function resolveActivityImage({
  image,
  href,
}: Activity): Promise<ActivityImage | null> {
  if (image === false) return null;
  if (image) return measure(image);
  if (!href) return null;

  if (href.startsWith("/blog/")) {
    const post = await getPostMeta(href.slice("/blog/".length));
    if (post?.image) return measure(post.image);
    return { src: `${href}/opengraph-image`, ...OG_SIZE };
  }

  const deck = speakerDeckSlug(href);
  if (deck) {
    const src = `${SPEAKERDECK_COVER_DIR}/${deck}.webp`;
    try {
      return measure(src);
    } catch {
      throw new Error(
        `public${src} がありません。pnpm activity:covers で表紙を取ってきてください`,
      );
    }
  }

  return null;
}
