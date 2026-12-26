import { type RefObject, useEffect, useEffectEvent } from "react";

export function useDismiss({
  ref,
  isOpen,
  onDismiss,
}: {
  ref: RefObject<HTMLElement | null>;
  isOpen: boolean;
  onDismiss: () => void;
}) {
  const handlePointerDown = useEffectEvent((event: PointerEvent) => {
    if (!ref.current?.contains(event.target as Node)) onDismiss();
  });
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape") onDismiss();
  });

  useEffect(() => {
    if (!isOpen) return;

    const controller = new AbortController();
    const { signal } = controller;
    document.addEventListener("pointerdown", (e) => handlePointerDown(e), {
      signal,
    });
    document.addEventListener("keydown", (e) => handleKeyDown(e), { signal });
    return () => controller.abort();
  }, [isOpen]);
}
