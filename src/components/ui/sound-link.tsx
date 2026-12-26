import { Link, useRouter } from "@void/react";
import type { MouseEventHandler, ReactNode } from "react";

import { playSound } from "@/lib/sound";

const LEAVE_MS = 600;

type SoundLinkProps = {
  href: string;
  className?: string;
  children: ReactNode;
  onClick?: MouseEventHandler<HTMLElement>;
  "aria-current"?: "page";
  "data-hover-sound"?: boolean;
};

export function SoundLink({ onClick, ...props }: SoundLinkProps) {
  const router = useRouter();
  const { pathname } = router.url;

  return (
    <Link
      {...props}
      onClick={(event) => {
        playSound("click");
        onClick?.(event);

        const { href } = props;

        if (
          event.defaultPrevented ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0
        ) {
          return;
        }

        const reducedMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        const path = href.split(/[?#]/)[0];
        if (path === pathname) {
          if (href !== path) return;
          event.preventDefault();
          window.scrollTo({
            top: 0,
            behavior: reducedMotion ? "auto" : "smooth",
          });
          if (window.location.hash) {
            window.history.replaceState(window.history.state, "", pathname);
          }
          return;
        }

        if (reducedMotion) return;

        event.preventDefault();
        document.documentElement.dataset.leaving = "true";
        window.setTimeout(() => router.visit(href), LEAVE_MS);
      }}
    />
  );
}
