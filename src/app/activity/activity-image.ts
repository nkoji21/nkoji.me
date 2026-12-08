import { readFileSync } from "node:fs";
import path from "node:path";
import { imageSize } from "image-size";
import { size as OG_SIZE } from "@/app/blog/[slug]/opengraph-image";
import type { PostMeta } from "@/lib/blog";
import {
  type Activity,
  SPEAKERDECK_COVER_DIR,
  speakerDeckSlug,
} from "./activities";

export type ActivityImage = { src: string; width: number; height: number };

const PUBLIC_DIR = path.join(process.cwd(), "public");

/** 比率は画像ごとに違うので、実寸を読んでレイアウトシフトを防ぐ */
function measure(src: string): ActivityImage {
  const { width, height } = imageSize(readFileSync(path.join(PUBLIC_DIR, src)));
  return { src, width, height };
}

/**
 * カードに出す画像を決める。全部に付けると流し読みしづらいので、
 * 自動で出すのは資料とブログだけにして、ほかは image を書いたときだけ出す。
 *   1. image を書いていればそれ（false なら出さない）
 *   2. 自分のブログ → 記事のカバー。なければ記事の OGP
 *   3. Speaker Deck → 保存しておいた表紙
 */
export function resolveActivityImage(
  { image, href }: Activity,
  posts: PostMeta[],
): ActivityImage | null {
  if (image === false) return null;
  if (image) return measure(image);
  if (!href) return null;

  if (href.startsWith("/blog/")) {
    const post = posts.find((p) => `/blog/${p.slug}` === href);
    if (post?.image) return measure(post.image);
    return { src: `${href}/opengraph-image`, ...OG_SIZE };
  }

  const deck = speakerDeckSlug(href);
  if (deck) {
    const src = `${SPEAKERDECK_COVER_DIR}/${deck}.jpg`;
    try {
      return measure(src);
    } catch {
      // 黙って画像なしにすると、取り忘れに気づけない
      throw new Error(
        `public${src} がありません。pnpm activity:covers で表紙を取ってきてください`,
      );
    }
  }

  return null;
}
