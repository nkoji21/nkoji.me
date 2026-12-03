"use client";

import { useEffect, useState } from "react";
import { IconCheck, IconLink } from "@/components/icons";
import { playSound } from "@/lib/sound";

/** コピーしたことを示すチェックを出しておく時間 */
const COPIED_MS = 1500;

/**
 * 見出しの左の余白に置く、見出しへのリンクをコピーするボタン。
 * 見出しにカーソルを合わせたときだけ見せる（見出しに group を付けておくこと）。
 * 本文の外に置くので、見出しの左端は本文と揃ったまま。
 * 余白の狭いモバイルでは出さない
 */
export function HeadingLink({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <button
      type="button"
      aria-label="リンクをコピー"
      onClick={async () => {
        playSound("click");
        const url = `${location.origin}${location.pathname}#${encodeURIComponent(id)}`;
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
        } catch {
          // 書き込めない環境（権限なしなど）では何もしない
        }
      }}
      // 縦は見出しの 1 行目の中央に合わせる。2 行になっても 1 行目の横に出る
      className="-translate-y-1/2 absolute top-[0.5lh] right-full mr-1 hidden size-7 items-center justify-center rounded-lg text-foreground opacity-0 transition-[opacity,background-color,color] duration-fast ease-out hover:bg-background-hover hover:text-foreground-strong focus-visible:opacity-100 group-hover:opacity-100 md:flex"
    >
      {copied ? (
        <IconCheck className="size-4.5" />
      ) : (
        <IconLink className="size-4.5" />
      )}
    </button>
  );
}
