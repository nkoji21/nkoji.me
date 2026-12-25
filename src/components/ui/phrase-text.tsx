import { Fragment } from "react";

export function PhraseText({ phrases }: { phrases: string[] }) {
  return (
    <span className="wrap-anywhere break-keep">
      {phrases.map((phrase, i) => (
        <Fragment key={i}>
          {i > 0 ? <wbr /> : null}
          {phrase}
        </Fragment>
      ))}
    </span>
  );
}
