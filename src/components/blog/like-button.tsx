import { useEffect, useMemo, useReducer, useState } from "react";

import { LikeBurst } from "@/components/blog/like-burst";
import { LikeCount } from "@/components/blog/like-count";
import { IconHeart, IconHeartOutline } from "@/components/icons";
import {
  forgetLikes,
  hasLiked,
  recallLikes,
  rememberLiked,
  rememberLikes,
} from "@/lib/like-memory";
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
  const { saved, unsaved, presses, likedBefore, status } = state;
  const [bursts, setBursts] = useState<number[]>([]);
  const total = displayedTotal(state);
  const filled = likedBefore || presses > 0;
  const filling = !likedBefore && presses === 1;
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
    if (hasLiked(slug)) dispatch({ type: "likedBefore" });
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

  const like = () => {
    playSound("click");
    queue.add();
    dispatch({ type: "liked" });
    rememberLiked(slug);
    setBursts((current) => [...current, presses]);
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={like}
        className="group flex touch-manipulation flex-col items-center gap-1 text-lg leading-normal select-none"
      >
        <span className="sr-only">いいね</span>
        <span className="relative size-18">
          {bursts.map((id) => (
            <LikeBurst
              key={id}
              mirrored={id % 2 === 1}
              onDone={() =>
                setBursts((current) => current.filter((other) => other !== id))
              }
            />
          ))}
          <span
            key={presses}
            className={`absolute inset-0 ${presses > 0 ? "anim-like-pop" : ""}`}
          >
            {!filled || filling ? (
              <IconHeartOutline
                className={`duration-fast absolute inset-0 transition-colors ease-out group-hover:text-accent ${filling ? "anim-like-outline-out" : ""}`}
              />
            ) : null}
            {filled ? (
              <IconHeart
                className={`absolute inset-0 text-accent ${filling ? "anim-like-fill" : ""}`}
              />
            ) : null}
          </span>
        </span>
        <LikeCount total={total} presses={presses} />
      </button>
      <output className={status === "failed" ? "text-sm" : "sr-only"}>
        {status === "saved" ? `いいねは ${total} 件です` : null}
        {status === "failed" ? "いいねを保存できませんでした" : null}
      </output>
    </div>
  );
}
