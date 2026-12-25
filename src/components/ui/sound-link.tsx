"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ComponentProps } from "react";
import { playSound } from "@/lib/sound";

const LEAVE_MS = 600;

export function SoundLink({ onClick, ...props }: ComponentProps<typeof Link>) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <Link
      {...props}
      onClick={(event) => {
        playSound("click");
        onClick?.(event);

        const href = typeof props.href === "string" ? props.href : null;

        if (
          event.defaultPrevented ||
          !href ||
          !href.startsWith("/") ||
          props.target === "_blank" ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0
        ) {
          return;
        }

        const path = href.split(/[?#]/)[0];
        if (path === pathname) {
          if (href !== path) return;
          event.preventDefault();
          const reduce = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
          ).matches;
          window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
          if (window.location.hash) {
            window.history.replaceState(window.history.state, "", pathname);
          }
          return;
        }

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          return;
        }

        event.preventDefault();
        document.documentElement.dataset.leaving = "true";
        window.setTimeout(() => router.push(href), LEAVE_MS);
      }}
    />
  );
}
