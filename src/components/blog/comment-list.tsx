import {
  type Comment,
  formatCommentDate,
  splitReferences,
  toCommentAnchor,
} from "@/lib/comments";
import { playSound } from "@/lib/sound";

type CommentListProps = {
  comments: Comment[];
  onReply: (number: number) => void;
};

export function CommentList({ comments, onReply }: CommentListProps) {
  const numbers = new Set(comments.map(({ number }) => number));

  return (
    <ol>
      {comments.map((comment) => (
        <li
          key={comment.number}
          id={toCommentAnchor(comment.number)}
          className="border-t border-line"
        >
          {comment.deleted ? (
            <p className="flex gap-2 py-5">
              <span className="font-bold">{comment.number}</span>
              削除されました
            </p>
          ) : (
            <article className="flex flex-col gap-2 pt-3 pb-5">
              <div className="flex items-center gap-3">
                <div className="flex flex-1 flex-wrap items-center gap-x-3">
                  <p className="flex gap-2 font-bold text-foreground-strong">
                    <span className="text-accent">{comment.number}</span>
                    名無しさん
                  </p>
                  <p className="flex flex-wrap gap-x-2 text-sm">
                    <time dateTime={new Date(comment.createdAt).toISOString()}>
                      {formatCommentDate(comment.createdAt)}
                    </time>
                    <span>ID:{comment.authorId}</span>
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`${comment.number} に返信`}
                  onClick={() => {
                    playSound("click");
                    onReply(comment.number);
                  }}
                  className="min-h-11 min-w-11 text-right text-sm text-accent transition-colors duration-fast ease-out hover:text-accent-hover"
                >
                  返信
                </button>
              </div>
              <CommentBody body={comment.body} numbers={numbers} />
            </article>
          )}
        </li>
      ))}
    </ol>
  );
}

function CommentBody({
  body,
  numbers,
}: {
  body: string;
  numbers: ReadonlySet<number>;
}) {
  return (
    <p className="wrap-anywhere whitespace-pre-wrap text-foreground-strong">
      {splitReferences(body, numbers).map((segment, index) =>
        segment.type === "text" ? (
          segment.text
        ) : (
          <a
            key={index}
            href={`#${toCommentAnchor(segment.number)}`}
            className="text-accent underline underline-offset-4"
          >
            &gt;&gt;{segment.number}
          </a>
        ),
      )}
    </p>
  );
}
