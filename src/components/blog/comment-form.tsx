import { type FormEvent, type RefObject, useId, useRef, useState } from "react";

import { type PostFailure, postComment } from "@/lib/comment-client";
import {
  type Comment,
  type CommentProblem,
  findCommentProblem,
  MAX_COMMENT_LENGTH,
  normalizeCommentBody,
} from "@/lib/comments";
import { playSound } from "@/lib/sound";
import { loadTurnstile, requestTurnstileToken } from "@/lib/turnstile";

const TURNSTILE_PRIVACY_URL =
  "https://www.cloudflare.com/turnstile-privacy-policy/";

const MESSAGES: Record<CommentProblem | PostFailure, string> = {
  empty: "コメントを書いてください",
  tooLong: `${MAX_COMMENT_LENGTH.toLocaleString("ja-JP")} 字までにしてください`,
  tooMany: "続けて書き込めません。1 分ほど待ってからもう一度押してください",
  notVerified:
    "スパムでないことを確かめられませんでした。もう一度押してください",
  failed: "書き込めませんでした。もう一度押してください",
};

type Status = "idle" | "sending" | "sent" | CommentProblem | PostFailure;

type CommentFormProps = {
  slug: string;
  draft: string;
  onDraftChange: (draft: string) => void;
  onPosted: (comments: Comment[]) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
};

export function CommentForm({
  slug,
  draft,
  onDraftChange,
  onPosted,
  textareaRef,
}: CommentFormProps) {
  const id = useId();
  const turnstileRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [interactive, setInteractive] = useState(false);
  const sending = status === "sending";
  const message =
    status === "idle" || sending || status === "sent" ? null : MESSAGES[status];

  const send = async (body: string): Promise<Status> => {
    if (!turnstileRef.current) return "failed";
    const token = await requestTurnstileToken(
      turnstileRef.current,
      setInteractive,
    ).catch(() => null);
    if (token === null) return "notVerified";

    const result = await postComment(slug, body, token);
    if (!result.ok) return result.failure;
    onPosted(result.comments);
    onDraftChange("");
    return "sent";
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    playSound("click");

    const body = normalizeCommentBody(draft);
    const problem = findCommentProblem(body);
    if (problem) {
      setStatus(problem);
      textareaRef.current?.focus();
      return;
    }

    setStatus("sending");
    setStatus(await send(body).catch((): Status => "failed"));
  };

  return (
    <form onSubmit={submit} className="flex flex-col">
      <label htmlFor={id} className="font-bold text-foreground-strong">
        コメントを書く
      </label>
      <textarea
        ref={textareaRef}
        id={id}
        value={draft}
        readOnly={sending}
        aria-invalid={message !== null}
        aria-describedby={`${id}-message`}
        onFocus={() => void loadTurnstile().catch(() => {})}
        onChange={(event) => {
          onDraftChange(event.target.value);
          setStatus("idle");
        }}
        className="mt-3 field-sizing-content min-h-33 w-full resize-y rounded-xl border border-foreground bg-surface px-4 py-3 text-foreground-strong"
      />
      <output
        id={`${id}-message`}
        className={message ? "mt-2 text-sm text-callout-alert" : "sr-only"}
      >
        {status === "sent" ? "書き込みました" : message}
      </output>
      <div ref={turnstileRef} className={interactive ? "mt-3" : ""} />
      <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <p className="text-sm">
          スパム対策に{" "}
          <a
            href={TURNSTILE_PRIVACY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent underline underline-offset-4"
          >
            Cloudflare Turnstile
          </a>{" "}
          を使っています。
        </p>
        <button
          type="submit"
          aria-disabled={sending}
          className="min-h-12.5 shrink-0 rounded-xl bg-accent px-6.5 font-bold text-on-accent transition-[background-color,transform] duration-fast ease-out hover:-translate-y-0.5 hover:bg-accent-hover active:translate-y-0 active:scale-97"
        >
          {sending ? "書き込み中…" : "書き込む"}
        </button>
      </div>
    </form>
  );
}
