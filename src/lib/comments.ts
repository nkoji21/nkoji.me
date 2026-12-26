export const MAX_COMMENT_LENGTH = 2000;

export type Comment =
  | {
      number: number;
      deleted: false;
      authorId: string;
      body: string;
      createdAt: number;
    }
  | { number: number; deleted: true };

export type CommentProblem = "empty" | "tooLong";

export type CommentRequest = { body: string; token: string };

const INVISIBLE = /[\p{C}\p{Z}\u115f\u1160\u3164\uffa0]/gu;
const UNSAFE_CONTROL = /[^\P{Cc}\n\t]|[\u202a-\u202e\u2066-\u2069]/gu;

export function normalizeCommentBody(body: string) {
  return body.replace(/\r\n?/g, "\n").replace(UNSAFE_CONTROL, "").trim();
}

export function findCommentProblem(body: string): CommentProblem | null {
  if (body.replace(INVISIBLE, "") === "") return "empty";
  if (body.length > MAX_COMMENT_LENGTH) return "tooLong";
  return null;
}

export function parseCommentRequest(input: unknown): CommentRequest | null {
  if (typeof input !== "object" || input === null) return null;
  if (!("body" in input) || !("token" in input)) return null;
  const { body, token } = input;
  if (typeof body !== "string" || typeof token !== "string") return null;
  const normalized = normalizeCommentBody(body);
  if (findCommentProblem(normalized) !== null) return null;
  return { body: normalized, token };
}

export type CommentSegment =
  | { type: "text"; text: string }
  | { type: "reference"; number: number };

export function splitReferences(
  body: string,
  numbers: ReadonlySet<number>,
): CommentSegment[] {
  const segments: CommentSegment[] = [];
  let end = 0;
  for (const match of body.matchAll(/>>(\d+)/g)) {
    const number = Number(match[1]);
    if (!numbers.has(number)) continue;
    if (match.index > end) {
      segments.push({ type: "text", text: body.slice(end, match.index) });
    }
    segments.push({ type: "reference", number });
    end = match.index + match[0].length;
  }
  if (end < body.length) segments.push({ type: "text", text: body.slice(end) });
  return segments;
}

export function appendReference(draft: string, number: number) {
  const reference = `>>${number}\n`;
  return draft === "" || draft.endsWith("\n")
    ? draft + reference
    : `${draft}\n${reference}`;
}

const ANCHOR_PREFIX = "comment-";

export const toCommentAnchor = (number: number) => `${ANCHOR_PREFIX}${number}`;

export const isCommentHash = (hash: string) =>
  hash.startsWith(`#${ANCHOR_PREFIX}`);

const dateFormat = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export const formatCommentDate = (createdAt: number) =>
  dateFormat.format(createdAt);
