import type { CSSProperties } from "react";

import { IconHeart } from "@/components/icons";

const HEARTS = [
  {
    size: 14,
    x: -26,
    y: -78,
    rotate: -18,
    delay: 60,
    color: "text-accent-hover",
  },
  { size: 22, x: 16, y: -90, rotate: 14, delay: 110, color: "text-accent" },
  {
    size: 16,
    x: 36,
    y: -66,
    rotate: 22,
    delay: 160,
    color: "text-accent-hover",
  },
];

export function LikeBurst({
  mirrored,
  onDone,
}: {
  mirrored: boolean;
  onDone: () => void;
}) {
  const direction = mirrored ? -1 : 1;

  return (
    <span aria-hidden="true" className="pointer-events-none">
      {HEARTS.map(({ size, x, y, rotate, delay, color }, index) => (
        <span
          key={delay}
          onAnimationEnd={(event) => {
            const isLast = index === HEARTS.length - 1;
            if (isLast && event.animationName === "like-fly-fade") onDone();
          }}
          className={`absolute anim-like-fly ${color}`}
          style={
            {
              width: size,
              height: size,
              left: `calc(50% - ${size / 2}px)`,
              top: `calc(20% - ${size / 2}px)`,
              "--fly-x": `${x * direction}px`,
              "--fly-y": `${y}px`,
              "--fly-rotate": `${rotate * direction}deg`,
              "--delay": `${delay}ms`,
            } as CSSProperties
          }
        >
          <IconHeart className="size-full" />
        </span>
      ))}
    </span>
  );
}
