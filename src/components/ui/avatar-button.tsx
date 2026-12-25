"use client";

import { Avatar } from "@/components/ui/avatar";
import { playSound } from "@/lib/sound";

export function AvatarButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => playSound("click")}
      aria-label="nkoji のアイコン"
      className={`anim-press rounded-full ${className ?? ""}`}
    >
      <Avatar className="size-full" />
    </button>
  );
}
