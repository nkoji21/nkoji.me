"use client";

import { type ComponentProps, useEffect, useRef, useState } from "react";
import { IconCheck, IconCopy, IconTextWrap } from "@/components/icons";
import { playSound } from "@/lib/sound";

/** コピーしたことを示すチェックを出しておく時間 */
const COPIED_MS = 1500;

const BUTTON =
  "flex size-8 items-center justify-center rounded-lg text-line transition-colors duration-fast ease-out hover:bg-foreground-strong hover:text-white aria-pressed:text-white";

/**
 * コードブロック（rehype-pretty-code の figure）の右上に、
 * 折り返しの切り替えとコピーのボタンを付ける。
 * マウスで見ているときは、ブロックにカーソルを合わせたときだけ出す。
 * タッチの端末ではカーソルを合わせられないので、いつも出しておく
 */
export function CodeBlock({ children, ...props }: ComponentProps<"figure">) {
  const ref = useRef<HTMLElement>(null);
  const [wrap, setWrap] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <figure {...props} ref={ref} data-wrap={wrap} className="group relative">
      {children}
      {/* 右上の角ごと塗り、ボタンの間や脇から後ろのコードが透けないようにする */}
      <div className="absolute top-0 right-0 flex gap-1 rounded-tr-xl rounded-bl-xl bg-code-surface p-2 transition-opacity duration-fast ease-out focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0">
        <button
          type="button"
          aria-label="折り返して表示"
          aria-pressed={wrap}
          onClick={() => {
            playSound("click");
            setWrap((v) => !v);
          }}
          className={BUTTON}
        >
          <IconTextWrap className="size-4.5" />
        </button>
        <button
          type="button"
          aria-label="コードをコピー"
          onClick={async () => {
            playSound("click");
            // 行ごとの span の間に改行の文字があるので、textContent で元のコードに戻る
            const code = ref.current?.querySelector("code")?.textContent ?? "";
            try {
              await navigator.clipboard.writeText(code);
              setCopied(true);
            } catch {
              // 書き込めない環境（権限なしなど）では何もしない
            }
          }}
          className={BUTTON}
        >
          {copied ? (
            <IconCheck className="size-4.5" />
          ) : (
            <IconCopy className="size-4.5" />
          )}
        </button>
      </div>
    </figure>
  );
}
