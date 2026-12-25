"use client";

import { useEffect, useState } from "react";

const TOP_ZONE = 80;
const HIDE_AFTER = 8;
const SHOW_AFTER = 24;

export function HeaderBar({ children }: { children: React.ReactNode }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let anchorY = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const moved = y - anchorY;

      if (y < TOP_ZONE) {
        setHidden(false);
        anchorY = y;
      } else if (moved > HIDE_AFTER) {
        setHidden(true);
        anchorY = y;
      } else if (moved < -SHOW_AFTER) {
        setHidden(false);
        anchorY = y;
      }
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      data-hidden={hidden}
      className={[
        "sticky top-0 z-40 hidden bg-background/80 py-4 backdrop-blur-md md:block",
        "transition-transform duration-base ease-out",
        "data-[hidden=true]:not-focus-within:-translate-y-full",
      ].join(" ")}
    >
      {children}
    </div>
  );
}
