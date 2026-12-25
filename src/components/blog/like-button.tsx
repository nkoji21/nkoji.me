import { useEffect, useMemo, useReducer } from "react";

import { IconHeart } from "@/components/icons";
import { createLikeQueue } from "@/lib/like-queue";
import { playSound } from "@/lib/sound";

type State = {
  saved: number | null;
  unsaved: number;
  presses: number;
  status: "idle" | "saved" | "failed";
};

type Action =
  | { type: "loaded"; total: number }
  | { type: "liked" }
  | { type: "saved"; total: number; count: number }
  | { type: "failed"; count: number };

const INITIAL: State = { saved: null, unsaved: 0, presses: 0, status: "idle" };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "loaded":
      return { ...state, saved: Math.max(state.saved ?? 0, action.total) };
    case "liked":
      return {
        ...state,
        unsaved: state.unsaved + 1,
        presses: state.presses + 1,
        status: "idle",
      };
    case "saved":
      return {
        ...state,
        saved: Math.max(state.saved ?? 0, action.total),
        unsaved: state.unsaved - action.count,
        status: "saved",
      };
    case "failed":
      return {
        ...state,
        unsaved: state.unsaved - action.count,
        status: "failed",
      };
  }
}

async function request(url: string, init?: RequestInit) {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(`${url} ${response.status}`);
  const { count }: { count: number } = await response.json();
  return count;
}

export function LikeButton({ slug }: { slug: string }) {
  const [{ saved, unsaved, presses, status }, dispatch] = useReducer(
    reducer,
    INITIAL,
  );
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
        onSaved: (total, count) => dispatch({ type: "saved", total, count }),
        onFailed: (count) => dispatch({ type: "failed", count }),
      }),
    [url],
  );

  useEffect(() => {
    request(url).then(
      (total) => dispatch({ type: "loaded", total }),
      () => {},
    );
  }, [url]);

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

  const total = saved === null && unsaved === 0 ? null : (saved ?? 0) + unsaved;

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
