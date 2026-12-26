import { expect, test } from "vite-plus/test";

import {
  appendReference,
  formatCommentDate,
  MAX_COMMENT_LENGTH,
  parseCommentRequest,
  splitReferences,
} from "./comments";

const token = "token";

test("前後の空白を消し、改行をそろえる", () => {
  expect(parseCommentRequest({ body: " 1\r\n2\r3 \n", token })).toEqual({
    body: "1\n2\n3",
    token,
  });
});

test("文字の向きを変える記号と制御文字を消す", () => {
  const body = "a\u202eb\u0000c\u2066d\te";
  expect(parseCommentRequest({ body, token })?.body).toBe("abcd\te");
});

test("絵文字と HTML はそのまま残す", () => {
  const body = "<script>alert(1)</script> 👨‍👩‍👧";
  expect(parseCommentRequest({ body, token })?.body).toBe(body);
});

test("上限ちょうどは受け付ける", () => {
  const body = "あ".repeat(MAX_COMMENT_LENGTH);
  expect(parseCommentRequest({ body, token })?.body).toBe(body);
});

test.each([
  { body: "", token },
  { body: " \n　", token },
  { body: "\u200b\u3164", token },
  { body: "あ".repeat(MAX_COMMENT_LENGTH + 1), token },
  { body: 1, token },
  { body: "a" },
  { token },
  null,
  "a",
])("%j を断る", (input) => {
  expect(parseCommentRequest(input)).toBeNull();
});

test("ある番号だけを参照にする", () => {
  expect(splitReferences(">>1 と >>9\n>>12", new Set([1, 12]))).toEqual([
    { type: "reference", number: 1 },
    { type: "text", text: " と >>9\n" },
    { type: "reference", number: 12 },
  ]);
});

test("参照がなければ本文をそのまま返す", () => {
  const body = '<a href="javascript:alert(1)">x</a>';
  expect(splitReferences(body, new Set([1]))).toEqual([
    { type: "text", text: body },
  ]);
});

test.each([
  ["", ">>3\n"],
  ["書きかけ", "書きかけ\n>>3\n"],
  [">>1\n", ">>1\n>>3\n"],
])("%j に参照を足す", (draft, expected) => {
  expect(appendReference(draft, 3)).toBe(expected);
});

test("日本時間で表示する", () => {
  expect(formatCommentDate(Date.UTC(2026, 11, 26, 15, 5))).toBe(
    "2026/12/27 00:05",
  );
});
