"use client";

import { useEffect, useState } from "react";

/** ページの上端からこの距離までは、スクロールの向きに関係なく出しておく */
const TOP_ZONE = 80;
/** 下へこれだけ進んだら隠す。少し読み進めただけで消えないようにする */
const HIDE_AFTER = 8;
/** 上へこれだけ戻ったら出す。トラックパッドの小さな揺れでは出さない */
const SHOW_AFTER = 24;

/**
 * 読んでいる間はヘッダーを隠し、上へ戻ろうとしたら出す。
 *
 * 向きは、前回 隠した／出した位置からの移動量で決める。
 * 毎フレームの差分で決めると、揺れのたびに出たり消えたりする。
 */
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
        // ヘッダーはモバイルでは出さないので、余白ごと隠す
        "sticky top-0 z-40 hidden bg-background/80 py-4 backdrop-blur-md md:block",
        "transition-transform duration-base ease-out",
        // キーボードでナビに入ったときは、隠れていても出す
        "data-[hidden=true]:not-focus-within:-translate-y-full",
      ].join(" ")}
    >
      {children}
    </div>
  );
}
