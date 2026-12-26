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
const KANJI_LEVELS = [
  { family: "M PLUS 1 Kanji 1", rows: [0xb0, 0xcf] },
  { family: "M PLUS 1 Kanji 2", rows: [0xd0, 0xf4] },
];
const KANJI_RANGE = "U+4E00-9FFF";
const TEXT_SOURCES = ["content/**/*.md", "src/**/*.{ts,tsx}"];

type FontFile = {
  family: string;
  weight: number;
  file: string;
  range?: string;
};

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

function listKanji([firstRow, lastRow]: number[]) {
  const decoder = new TextDecoder("euc-jp");
  const kanji: string[] = [];
  for (let row = firstRow; row <= lastRow; row++) {
    for (let cell = 0xa1; cell <= 0xfe; cell++) {
      kanji.push(decoder.decode(new Uint8Array([row, cell])));
    }
  }
  return kanji.filter((character) => /^\p{Script=Han}$/u.test(character));
}

async function createFontFile(source: string, name: string, text: string) {
  const font = await readFile(path.join(PACKAGE_DIR, source));
  const file = path.join(CACHE_DIR, `${name}.woff2`);
  await writeFile(
    file,
    await subsetFont(font, text, { targetFormat: "woff2" }),
  );
  return file;
}

async function createFontFiles() {
  const text = await collectText();
  const used = new Set(text);
  await mkdir(CACHE_DIR, { recursive: true });

  const [main, kanji] = await Promise.all([
    Promise.all(
      FACES.map(async ({ weight, source }): Promise<FontFile> => ({
        family: FAMILY,
        weight,
        file: await createFontFile(source, `m-plus-1-${weight}`, text),
      })),
    ),
    Promise.all(
      KANJI_LEVELS.map(async ({ family, rows }, i): Promise<FontFile> => {
        const [{ weight, source }] = FACES;
        const unused = listKanji(rows).filter(
          (character) => !used.has(character),
        );
        return {
          family,
          weight,
          file: await createFontFile(
            source,
            `m-plus-1-kanji-${i + 1}`,
            unused.join(""),
          ),
          range: KANJI_RANGE,
        };
      }),
    ),
  ]);
  return { main, kanji };
}

const fullFontFiles: FontFile[] = FACES.map(({ weight, source }) => ({
  family: FAMILY,
  weight,
  file: path.join(PACKAGE_DIR, source),
}));

const toFontFace = ({ family, weight, file, range }: FontFile) => `@font-face {
  font-family: "${family}";
  src: url("${file}");
  font-weight: ${weight};
  font-display: swap;${range ? `\n  unicode-range: ${range};` : ""}
}`;

export function fontsPlugin(): Plugin {
  let isBuild = false;
  let pending: ReturnType<typeof createFontFiles> | undefined;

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
      const { main: files, kanji } = pending
        ? await pending
        : { main: fullFontFiles, kanji: [] };
      if (id === `\0${CSS_ID}`) {
        return [...files, ...kanji].map(toFontFace).join("\n");
      }

      const imports = files.map(
        ({ file }, i) =>
          `import url${i} from ${JSON.stringify(`${file}?url`)};`,
      );
      const urls = files.map((_, i) => `url${i}`);
      return `${imports.join("\n")}\nexport default [${urls.join(", ")}];`;
    },
  };
}
