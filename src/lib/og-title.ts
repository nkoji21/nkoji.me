import { splitPhrases } from "@/lib/phrases";

/** 大きい順に試し、MAX_LINES 行に収まる最初の大きさを使う */
const FONT_SIZES = [64, 56, 48, 40] as const;
const MAX_LINES = 3;

/**
 * 1 文字の幅を、文字の大きさに対する比でざっくり見積もる。
 * 和文は全角なので 1。M PLUS 1 Bold の欧文は 0.6 前後、空白は 0.3 ほど
 */
function charWidth(char: string) {
  if (char === " ") return 0.3;
  // Latin-1 までを欧文として扱う
  return (char.codePointAt(0) ?? 0) <= 0xff ? 0.62 : 1;
}

function phraseWidth(phrase: string, fontSize: number) {
  let width = 0;
  for (const char of phrase) width += charWidth(char);
  return width * fontSize;
}

/** 文節を左から詰めたときの行数 */
function countLines(phrases: string[], fontSize: number, maxWidth: number) {
  let lines = 1;
  let current = 0;
  for (const phrase of phrases) {
    const width = phraseWidth(phrase.trimEnd(), fontSize);
    if (current > 0 && current + width > maxWidth) {
      lines++;
      current = 0;
    }
    current += phraseWidth(phrase, fontSize);
  }
  return lines;
}

/**
 * OG 画像のタイトルを、文節の切れ目でだけ折り返せる形にする。
 *
 * Satori は日本語をどこでも折り返し、word-break: keep-all も単語単位にしか効かない。
 * そこで文節ごとに「中では折り返さない」箱にして並べ、箱の切れ目で折り返させる。
 * 箱に分けると Satori の行数の省略（lineClamp）が使えないので、
 * 3 行に収まる大きさを見積もりで選ぶ。
 */
export function layoutOgTitle(title: string, maxWidth: number) {
  // 文節の頭の空白は前の文節の末尾へ移す。行頭に空白が出ないように
  const phrases: string[] = [];
  for (const phrase of splitPhrases(title)) {
    const trimmed = phrase.trimStart();
    if (phrases.length > 0 && trimmed.length < phrase.length) {
      phrases[phrases.length - 1] += " ";
    }
    if (trimmed) phrases.push(trimmed);
  }

  const fontSize =
    FONT_SIZES.find(
      (size) => countLines(phrases, size, maxWidth) <= MAX_LINES,
    ) ?? FONT_SIZES[FONT_SIZES.length - 1];

  return { phrases, fontSize, maxLines: MAX_LINES };
}
