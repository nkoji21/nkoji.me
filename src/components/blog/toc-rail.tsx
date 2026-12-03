"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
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

  // 印の線は 1 本だけ置き、読んでいる節の位置と高さへ動かす
  const listRef = useRef<HTMLUListElement>(null);
  const [marker, setMarker] = useState<{ top: number; height: number }>();

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || !activeId) return;

    const measure = () => {
      const link = list.querySelector<HTMLElement>(
        `[data-toc-id="${CSS.escape(activeId)}"]`,
      );
      if (link) setMarker({ top: link.offsetTop, height: link.offsetHeight });
    };
    measure();

    // 幅が変わって項目の折り返しが変わると、位置も高さも変わる
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [activeId]);

  if (items.length === 0) return null;

  return (
    <nav aria-label="もくじ" className="text-sm">
      <p className="pb-2 text-xs">もくじ</p>
      <ul ref={listRef} className="relative border-line border-l">
        {/*
          並びの線の上に重ねて、太い線で読んでいる節を示す。
          最初の位置が決まるまでは出さない（0 の位置から滑ってこないように）
        */}
        {marker ? (
          <span
            aria-hidden="true"
            className="-left-px absolute top-0 w-0.5 bg-foreground-strong transition-[transform,height] duration-base ease-out"
            style={{
              transform: `translateY(${marker.top}px)`,
              height: marker.height,
            }}
          />
        ) : null}
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              data-toc-id={item.id}
              aria-current={item.id === activeId ? "location" : undefined}
              // 読んでいる節だけを濃くし、ほかは薄くして差をはっきりさせる。
              // 70% は背景とのコントラストが 3:1 を保てる薄さ
              className="block py-2 pl-4 text-foreground/70 transition-colors duration-base ease-out hover:text-foreground-strong aria-[current=location]:text-foreground-strong"
            >
              <PhraseText phrases={item.phrases} />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
