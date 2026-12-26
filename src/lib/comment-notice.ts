import { toCommentAnchor } from "@/lib/comments";
import { SITE_URL } from "@/lib/site";

type NoticeInput = {
  slug: string;
  title: string;
  number: number;
  authorId: string;
  body: string;
};

export function buildCommentNotice({
  slug,
  title,
  number,
  authorId,
  body,
}: NoticeInput) {
  return {
    subject: `コメント ${number}:「${title}」`,
    text: [
      `${number} 名無しさん ID:${authorId}`,
      "",
      body,
      "",
      `${SITE_URL}/blog/${slug}#${toCommentAnchor(number)}`,
      "",
      "消すとき:",
      `pnpm exec void db execute --remote "UPDATE comments SET body = NULL WHERE slug = '${slug}' AND number = ${number}"`,
    ].join("\n"),
  };
}
