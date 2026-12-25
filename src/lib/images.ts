import { createHash } from "node:crypto";
import { existsSync, globSync, readFileSync } from "node:fs";
import path from "node:path";

import { imageSize } from "image-size";
import sharp from "sharp";

export type ResponsiveImage = {
  src: string;
  srcSet: string;
  width: number;
  height: number;
};

export type ImageVariant = {
  source: string;
  width: number;
  fileName: string;
};

const PUBLIC_DIR = path.resolve("public");
const WIDTHS = [128, 256, 384, 640, 828, 1080, 1200, 1920];
const FALLBACK_WIDTH = 1080;
const QUALITY = 75;

function inspect(source: string) {
  const content = readFileSync(path.join(PUBLIC_DIR, source));
  const { width, height } = imageSize(content);
  const hash = createHash("sha256")
    .update(content)
    .update(String(QUALITY))
    .digest("hex")
    .slice(0, 8);
  return { width, height, hash };
}

export function listVariants(source: string): ImageVariant[] {
  const { width, hash } = inspect(source);
  const largest = Math.min(width, WIDTHS[WIDTHS.length - 1]);
  const { name } = path.parse(source);
  return [...WIDTHS.filter((candidate) => candidate < largest), largest].map(
    (candidate) => ({
      source,
      width: candidate,
      fileName: `assets/images/${name}-${hash}-${candidate}w.webp`,
    }),
  );
}

export function describeImage(source: string): ResponsiveImage {
  if (path.extname(source) !== ".webp") {
    throw new Error(`${source} を WebP に変換してください`);
  }
  const { width, height } = inspect(source);
  const variants = listVariants(source);
  const fallback =
    variants.find((variant) => variant.width >= FALLBACK_WIDTH) ??
    variants[variants.length - 1];
  return {
    src: `/${fallback.fileName}`,
    srcSet: variants
      .map((variant) => `/${variant.fileName} ${variant.width}w`)
      .join(", "),
    width,
    height,
  };
}

export function describeImageInDraft(source: string): ResponsiveImage | null {
  const isWriting = process.env.NODE_ENV === "development";
  if (isWriting && !existsSync(path.join(PUBLIC_DIR, source))) return null;
  return describeImage(source);
}

export function listPublicImages() {
  return globSync("**/*.webp", { cwd: PUBLIC_DIR }).map(
    (file) => `/${file.split(path.sep).join("/")}`,
  );
}

export function renderVariant({ source, width }: ImageVariant) {
  return sharp(path.join(PUBLIC_DIR, source), { pages: -1 })
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: QUALITY })
    .toBuffer();
}
