import { useEffect, useMemo, useReducer } from "react";

import { IconHeart } from "@/components/icons";
import { forgetLikes, recallLikes, rememberLikes } from "@/lib/like-memory";
import { createLikeQueue } from "@/lib/like-queue";
import {
  displayedTotal,
  INITIAL_LIKE_STATE,
  likeReducer,
} from "@/lib/like-state";
import { playSound } from "@/lib/sound";

async function request(url: string, init?: RequestInit) {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(`${url} ${response.status}`);
  const { count }: { count: number } = await response.json();
  return count;
}

export function LikeButton({ slug }: { slug: string }) {
  const [state, dispatch] = useReducer(likeReducer, INITIAL_LIKE_STATE);
  const { saved, unsaved, presses, status } = state;
  const total = displayedTotal(state);
  const url = `/api/likes/${slug}`;

  const queue = useMemo(
    () =>
      createLikeQueue({
        send: (count) =>
          request(url, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ count }),
            keepalive: true,
          }),
        onSaved: (savedTotal, count) => {
          forgetLikes(slug);
          dispatch({ type: "saved", total: savedTotal, count });
        },
        onFailed: (count) => {
          forgetLikes(slug);
          dispatch({ type: "failed", count });
        },
      }),
    [slug, url],
  );

  useEffect(() => {
    const remembered = recallLikes(slug);
    if (remembered !== null) dispatch({ type: "loaded", total: remembered });
    request(url).then(
      (loadedTotal) => dispatch({ type: "loaded", total: loadedTotal }),
      () => {},
    );
  }, [slug, url]);

  useEffect(() => {
    if (saved !== null && unsaved > 0) rememberLikes(slug, saved + unsaved);
  }, [slug, saved, unsaved]);

  useEffect(() => {
    const flushWhenHidden = () => {
      if (document.visibilityState === "hidden") queue.flush();
    };
    document.addEventListener("visibilitychange", flushWhenHidden);
    return () => {
      document.removeEventListener("visibilitychange", flushWhenHidden);
      queue.flush();
    };
  }, [queue]);

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => {
          playSound("click");
          queue.add();
          dispatch({ type: "liked" });
        }}
        className="duration-fast relative inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-xs text-foreground-strong transition-[background-color,transform] ease-out hover:bg-surface-hover active:scale-97"
      >
        <span
          key={presses}
          className={presses > 0 ? "anim-like-pop" : undefined}
        >
          <IconHeart className="size-4 text-accent" />
        </span>
        いいね
        <span className="min-w-[3ch] text-right tabular-nums">{total}</span>
        {presses > 0 ? (
          <span
            key={`plus-${presses}`}
            aria-hidden="true"
            className="pointer-events-none absolute -top-2 right-3 anim-like-float font-bold text-accent"
          >
            +1
          </span>
        ) : null}
      </button>
      <output className={status === "failed" ? "text-xs" : "sr-only"}>
        {status === "saved" ? `いいねは ${total} 件です` : null}
        {status === "failed" ? "いいねを保存できませんでした" : null}
      </output>
    </div>
  );
}
