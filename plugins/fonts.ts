import { globSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import subsetFont from "subset-font";
import type { Plugin } from "vite";

const CSS_ID = "virtual:fonts.css";
const URLS_ID = "virtual:font-urls";
const FAMILY = "M PLUS 1";
const PACKAGE_DIR = path.resolve("node_modules/@expo-google-fonts/m-plus-1");
const CACHE_DIR = path.resolve("node_modules/.cache/nkoji-fonts");
const FACES = [
  { weight: 500, source: "500Medium/MPLUS1_500Medium.ttf" },
  { weight: 700, source: "700Bold/MPLUS1_700Bold.ttf" },
];
const TEXT_SOURCES = ["content/**/*.md", "src/**/*.{ts,tsx}"];

type FontFile = { weight: number; file: string };

function toCharacters(start: number, end: number) {
  return Array.from({ length: end - start + 1 }, (_, i) =>
    String.fromCodePoint(start + i),
  );
}

const ALWAYS_INCLUDED = [
  ...toCharacters(0x20, 0x7e),
  ...toCharacters(0x3000, 0x30ff),
];

async function collectText() {
  const texts = await Promise.all(
    globSync(TEXT_SOURCES).map((file) => readFile(file, "utf8")),
  );
  return [...new Set([...ALWAYS_INCLUDED, ...texts.join("")])]
    .toSorted()
    .join("");
}

async function createFontFiles(): Promise<FontFile[]> {
  const text = await collectText();
  await mkdir(CACHE_DIR, { recursive: true });
  return Promise.all(
    FACES.map(async ({ weight, source }) => {
      const font = await readFile(path.join(PACKAGE_DIR, source));
      const file = path.join(CACHE_DIR, `m-plus-1-${weight}.woff2`);
      await writeFile(
        file,
        await subsetFont(font, text, { targetFormat: "woff2" }),
      );
      return { weight, file };
    }),
  );
}

const fullFontFiles = FACES.map(({ weight, source }) => ({
  weight,
  file: path.join(PACKAGE_DIR, source),
}));

const toFontFace = ({ weight, file }: FontFile) => `@font-face {
  font-family: "${FAMILY}";
  src: url("${file}");
  font-weight: ${weight};
  font-display: swap;
}`;

export function fontsPlugin(): Plugin {
  let isBuild = false;
  let pending: Promise<FontFile[]> | undefined;

  return {
    name: "nkoji:fonts",
    configResolved(config) {
      isBuild = config.command === "build";
    },
    resolveId(id) {
      if (id === CSS_ID || id === URLS_ID) return `\0${id}`;
    },
    async load(id) {
      if (id !== `\0${CSS_ID}` && id !== `\0${URLS_ID}`) return;

      if (isBuild) pending ??= createFontFiles();
      const files = pending ? await pending : fullFontFiles;
      if (id === `\0${CSS_ID}`) return files.map(toFontFace).join("\n");

      const imports = files.map(
        ({ file }, i) =>
          `import url${i} from ${JSON.stringify(`${file}?url`)};`,
      );
      const urls = files.map((_, i) => `url${i}`);
      return `${imports.join("\n")}\nexport default [${urls.join(", ")}];`;
    },
  };
}
