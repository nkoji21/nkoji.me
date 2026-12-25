import { Fragment } from "react";

export function PhraseText({ phrases }: { phrases: string[] }) {
  return (
    <span className="break-keep wrap-anywhere">
      {phrases.map((phrase, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 並びは変わらない
        <Fragment key={i}>
          {i > 0 ? <wbr /> : null}
          {phrase}
        </Fragment>
      ))}
    </span>
  );
}
