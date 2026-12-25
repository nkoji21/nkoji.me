"use client";

import { useEffect, useState } from "react";
import { IconCheck, IconLink } from "@/components/icons";
import { playSound } from "@/lib/sound";

const COPIED_MS = 1500;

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
        } catch {}
      }}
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
