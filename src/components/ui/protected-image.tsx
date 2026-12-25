import type { ComponentProps, MouseEvent } from "react";

import { Image } from "@/components/ui/image";

function preventContextMenu(event: MouseEvent) {
  event.preventDefault();
}

export function ProtectedImage({
  className,
  ...props
}: ComponentProps<typeof Image>) {
  return (
    <div className={`relative overflow-hidden ${className || ""}`}>
      <Image
        {...props}
        className="block select-none [-webkit-touch-callout:none]"
        draggable={false}
      />
      <div
        className="absolute inset-0 z-10"
        onContextMenu={preventContextMenu}
        aria-hidden="true"
      />
    </div>
  );
}
