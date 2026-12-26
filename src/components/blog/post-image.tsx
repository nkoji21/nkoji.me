import { useRef, useState } from "react";

import { IconX } from "@/components/icons";
import { Image } from "@/components/ui/image";
import { playSound } from "@/lib/sound";

const MAX_WIDTH = 560;

export function PostImage({
  src,
  srcSet,
  alt,
  width,
  height,
}: {
  src?: string;
  srcSet?: string;
  alt?: string;
  width?: number;
  height?: number;
}) {
  const [zoomed, setZoomed] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  function open() {
    playSound("click");
    setZoomed(true);
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
  }

  function handleClose() {
    playSound("click");
    setZoomed(false);
  }

  if (!src) return null;

  if (!width || !height) {
    return <img src={src} alt={alt ?? ""} className="rounded-xl" />;
  }

  const image = { src, srcSet, width, height };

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
          image={image}
          alt={alt ?? ""}
          sizes={`${MAX_WIDTH}px`}
          className="h-auto w-full rounded-xl"
        />
      </button>

      <dialog
        ref={dialogRef}
        onClose={handleClose}
        aria-label={alt || "拡大画像"}
        className="fixed inset-0 z-50 size-full max-h-full max-w-full items-center justify-center bg-background/95 p-4 open:flex"
      >
        {zoomed ? (
          <>
            <button
              type="button"
              onClick={close}
              tabIndex={-1}
              aria-hidden="true"
              className="absolute inset-0"
            />
            <div className="pointer-events-none relative flex max-h-full w-full max-w-240 items-center justify-center">
              <Image
                image={image}
                alt={alt ?? ""}
                sizes="100vw"
                className="h-auto max-h-[90dvh] w-full rounded-none object-contain"
              />
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="閉じる"
              className="absolute top-4 right-4 flex size-11 items-center justify-center rounded-full bg-surface text-foreground-strong transition-colors duration-fast ease-out hover:bg-surface-hover"
            >
              <IconX className="size-4.5" />
            </button>
          </>
        ) : null}
      </dialog>
    </>
  );
}
