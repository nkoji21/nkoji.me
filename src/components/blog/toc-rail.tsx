"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PhraseText } from "@/components/ui/phrase-text";
import type { TocItem } from "@/lib/blog";

const READING_LINE = 120;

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

    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [activeId]);

  if (items.length === 0) return null;

  return (
    <nav aria-label="もくじ" className="text-sm">
      <p className="pb-2 text-xs">もくじ</p>
      <ul ref={listRef} className="relative border-line border-l">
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
