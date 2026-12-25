import { loadDefaultJapaneseParser } from "budoux";

const parser = loadDefaultJapaneseParser();

const NO_LINE_START = new Set([
  ..."、。，．,.・：；:;！？!?）」』】〕〉》］｝)]}ー々ゝゞヽヾぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ",
]);

const NO_LINE_END = new Set([..."（「『【〔〈《［｛([{"]);

export function splitPhrases(text: string): string[] {
  const phrases: string[] = [];

  for (const chunk of parser.parse(text)) {
    let head = chunk;

    while (phrases.length > 0 && head && NO_LINE_START.has(head[0])) {
      phrases[phrases.length - 1] += head[0];
      head = head.slice(1);
    }
    if (!head) continue;

    const prev = phrases[phrases.length - 1];
    if (prev && NO_LINE_END.has(prev[prev.length - 1])) {
      phrases[phrases.length - 1] = prev + head;
    } else {
      phrases.push(head);
    }
  }

  return phrases;
}
