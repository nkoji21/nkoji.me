import { Fragment } from "react";

/**
 * 文節の切れ目でだけ折り返す。切れ目に <wbr> を置き、それ以外では keep-all で折り返さない。
 * 文節が枠より長いときだけ、はみ出さないようにどこでも折り返す。
 *
 * 文節に分けるのはサーバーで済ませておく（BudouX をブラウザに送らないため）。
 * サーバーコンポーネントからは Phrases を使う
 */
export function PhraseText({ phrases }: { phrases: string[] }) {
  return (
    <span className="break-keep wrap-anywhere">
      {phrases.map((phrase, i) => (
        // 同じ文節が 2 回出ることがあるので、順番を key にする
        // biome-ignore lint/suspicious/noArrayIndexKey: 並びは変わらない
        <Fragment key={i}>
          {i > 0 ? <wbr /> : null}
          {phrase}
        </Fragment>
      ))}
    </span>
  );
}
