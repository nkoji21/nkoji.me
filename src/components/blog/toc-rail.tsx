"use client";

import { useEffect, useState } from "react";
import { PhraseText } from "@/components/ui/phrase-text";
import type { TocItem } from "@/lib/blog";

/**
 * 見出しがこの線（画面の上から px）より上に来たら、その節を読んでいるとみなす。
 * 見出しへ飛んだときに止まる位置（globals.css の scroll-padding-top: 6rem）より少し下
 */
const READING_LINE = 120;

/** 本文の右に置くもくじ。読んでいる節に印を付ける */
export function TocRail({ items }: { items: TocItem[] }) {
  const [activeId, setActiveId] = useState(items[0]?.id);

  useEffect(() => {
    const headings = items
      .map((item) => document.getElementById(item.id))
      .filter((el) => el !== null);
    if (headings.length === 0) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;

      // 最後の節が短いと線まで上がってこないので、最後まで読んだら最後の節にする
      if (atBottom) {
        setActiveId(headings[headings.length - 1].id);
        return;
      }

      let current = headings[0].id;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top > READING_LINE) break;
        current = heading.id;
      }
      setActiveId(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [items]);

  if (items.length === 0) return null;

  return (
    <nav aria-label="もくじ" className="text-sm">
      <p className="pb-1 text-xs">もくじ</p>
      <ul className="border-line border-l">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={item.id === activeId ? "location" : undefined}
              // 印の線は、並びの線の上に重ねて太く見せる
              className="-ml-px block border-transparent border-l-2 py-1 pl-4 text-foreground transition-colors duration-fast ease-out hover:text-foreground-strong aria-[current=location]:border-foreground-strong aria-[current=location]:text-foreground-strong"
            >
              <PhraseText phrases={item.phrases} />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
