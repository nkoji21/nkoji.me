/*
 * Activity に載せた Speaker Deck の資料の表紙（OGP）を public に保存する。
 *   pnpm activity:covers
 * ビルドのたびに取りに行くと、先方の都合で見た目が変わったり消えたりするので、
 * 一度保存してコミットする。すでにある表紙は取り直さない（取り直すときは消してから）
 */
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {
  ACTIVITIES,
  SPEAKERDECK_COVER_DIR,
  speakerDeckSlug,
} from "../src/lib/activity/activities.ts";

const outDir = path.join(
  import.meta.dirname,
  "..",
  "public",
  SPEAKERDECK_COVER_DIR,
);
await mkdir(outDir, { recursive: true });

function findOgImage(html: string) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    if (!/property=["']og:image["']/i.test(tag)) continue;
    const content = tag.match(/content=["']([^"']+)["']/i)?.[1];
    if (content) return content.replaceAll("&amp;", "&");
  }
  return null;
}

for (const { href } of ACTIVITIES) {
  const slug = href ? speakerDeckSlug(href) : null;
  if (!href || !slug) continue;

  const file = path.join(outDir, `${slug}.webp`);
  if (existsSync(file)) {
    console.log(`skip  ${slug}`);
    continue;
  }

  const page = await fetch(href);
  if (!page.ok) throw new Error(`${href} を読めませんでした（${page.status}）`);
  const ogImage = findOgImage(await page.text());
  if (!ogImage) throw new Error(`${href} に og:image がありません`);

  const image = await fetch(ogImage);
  if (!image.ok)
    throw new Error(`${ogImage} を読めませんでした（${image.status}）`);
  await sharp(Buffer.from(await image.arrayBuffer()))
    .webp({ quality: 85, effort: 6 })
    .toFile(file);
  console.log(`saved ${slug}`);
}
