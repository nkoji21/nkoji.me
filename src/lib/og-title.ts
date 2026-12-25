import { splitPhrases } from "@/lib/phrases";

const FONT_SIZES = [64, 56, 48, 40] as const;
const MAX_LINES = 3;

function charWidth(char: string) {
  if (char === " ") return 0.3;
  return (char.codePointAt(0) ?? 0) <= 0xff ? 0.62 : 1;
}

function phraseWidth(phrase: string, fontSize: number) {
  let width = 0;
  for (const char of phrase) width += charWidth(char);
  return width * fontSize;
}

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

export function layoutOgTitle(title: string, maxWidth: number) {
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
