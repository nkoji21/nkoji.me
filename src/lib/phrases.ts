import { loadDefaultJapaneseParser } from "budoux";

const parser = loadDefaultJapaneseParser();

/**
 * 行頭に来てはいけない文字（JIS X 4051 の行頭禁則から、よく出るものを抜いた）。
 * BudouX はたいてい句読点を前の文節に付けるが、記号が続くと文節の頭に来ることがある
 */
const NO_LINE_START = new Set([
  ..."、。，．,.・：；:;！？!?）」』】〕〉》］｝)]}ー々ゝゞヽヾぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ",
]);

/** 行末に来てはいけない文字（開き括弧） */
const NO_LINE_END = new Set([..."（「『【〔〈《［｛([{"]);

/**
 * 文を、折り返してよい切れ目で区切る。
 * BudouX で文節に分け、禁則に触れる切れ目は前後の文節につなぎ直す。
 */
export function splitPhrases(text: string): string[] {
  const phrases: string[] = [];

  for (const chunk of parser.parse(text)) {
    let head = chunk;

    // 行頭に来てはいけない文字は、前の文節の末尾へ寄せる
    while (phrases.length > 0 && head && NO_LINE_START.has(head[0])) {
      phrases[phrases.length - 1] += head[0];
      head = head.slice(1);
    }
    if (!head) continue;

    // 前の文節が開き括弧で終わっていたら、この文節とつなげる
    const prev = phrases[phrases.length - 1];
    if (prev && NO_LINE_END.has(prev[prev.length - 1])) {
      phrases[phrases.length - 1] = prev + head;
    } else {
      phrases.push(head);
    }
  }

  return phrases;
}
