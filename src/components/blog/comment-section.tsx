import { useCallback, useEffect, useId, useRef, useState } from "react";

import { CommentForm } from "@/components/blog/comment-form";
import { CommentList } from "@/components/blog/comment-list";
import { fetchComments } from "@/lib/comment-client";
import { appendReference, type Comment, isCommentHash } from "@/lib/comments";
import { playSound } from "@/lib/sound";

const LOAD_MARGIN = "600px";

export function CommentSection({ slug }: { slug: string }) {
  const headingId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [failed, setFailed] = useState(false);
  const [draft, setDraft] = useState("");

  const load = useCallback(async () => {
    try {
      setComments(await fetchComments(slug));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [slug]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting && !isCommentHash(location.hash)) return;
        observer.disconnect();
        void load();
      },
      { rootMargin: LOAD_MARGIN },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [load]);

  const loaded = comments.length > 0;
  useEffect(() => {
    if (!loaded || !isCommentHash(location.hash)) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [loaded]);

  const reply = (number: number) => {
    setDraft((current) => appendReference(current, number));
    textareaRef.current?.focus();
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby={headingId}
      className="flex flex-col gap-8"
    >
      <div className="flex flex-col gap-4">
        <h2
          id={headingId}
          className="text-[1.375rem] font-bold text-foreground-strong"
        >
          コメント{loaded ? ` ${comments.length}` : null}
        </h2>
        {failed ? (
          <div role="alert" className="flex flex-wrap items-center gap-x-4">
            <p>コメントを読み込めませんでした</p>
            <button
              type="button"
              onClick={() => {
                playSound("click");
                void load();
              }}
              className="min-h-11 text-accent underline underline-offset-4"
            >
              もう一度読み込む
            </button>
          </div>
        ) : null}
        {loaded ? <CommentList comments={comments} onReply={reply} /> : null}
      </div>
      <CommentForm
        slug={slug}
        draft={draft}
        onDraftChange={setDraft}
        onPosted={(posted) => {
          setComments(posted);
          setFailed(false);
        }}
        textareaRef={textareaRef}
      />
    </section>
  );
}
