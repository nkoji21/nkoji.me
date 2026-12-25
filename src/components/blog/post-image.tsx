"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { IconX } from "@/components/icons";
import { playSound } from "@/lib/sound";

const MAX_WIDTH = 560;

export function PostImage({
  src,
  alt,
  width,
  height,
}: {
  src?: string;
  alt?: string;
  width?: number;
  height?: number;
}) {
  const [zoomed, setZoomed] = useState(false);

  const open = useCallback(() => {
    playSound("click");
    setZoomed(true);
  }, []);
  const close = useCallback(() => {
    playSound("click");
    setZoomed(false);
  }, []);

  useEffect(() => {
    if (!zoomed) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);

    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
    };
  }, [zoomed, close]);

  if (!src) return null;

  if (!width || !height) {
    // biome-ignore lint/performance/noImgElement: 実寸が取れない画像のフォールバック
    return <img src={src} alt={alt ?? ""} className="rounded-xl" />;
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label={alt ? `${alt}を拡大する` : "画像を拡大する"}
        className="block transition-opacity duration-fast ease-out hover:opacity-85"
        style={{ maxWidth: Math.min(width, MAX_WIDTH) }}
      >
        <Image
          src={src}
          alt={alt ?? ""}
          width={width}
          height={height}
          sizes={`${MAX_WIDTH}px`}
          className="h-auto w-full rounded-xl"
        />
      </button>

      {zoomed && (
        <dialog
          open
          aria-label={alt || "拡大画像"}
          className="fixed inset-0 z-50 flex size-full max-h-full max-w-full items-center justify-center bg-background/95 p-4"
        >
          <button
            type="button"
            onClick={close}
            aria-label="閉じる"
            className="absolute inset-0"
          />
          <div className="pointer-events-none relative flex max-h-full w-full max-w-240 items-center justify-center">
            <Image
              src={src}
              alt={alt ?? ""}
              width={width}
              height={height}
              sizes="100vw"
              className="h-auto max-h-[90dvh] w-full rounded-none object-contain"
            />
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="閉じる"
            className="absolute top-4 right-4 flex size-9 items-center justify-center rounded-full bg-surface text-foreground-strong transition-colors duration-fast ease-out hover:bg-surface-hover"
          >
            <IconX className="size-4.5" />
          </button>
        </dialog>
      )}
    </>
  );
}
