import { expect, test } from "vite-plus/test";

import { toAuthorId } from "./comment-author-id";

const secret = "secret";
const noon = Date.UTC(2026, 11, 26, 3);

test("8 文字で、IP アドレスを含まない", async () => {
  expect(await toAuthorId("203.0.113.5", noon, secret)).toMatch(
    /^[A-Za-z0-9+/]{8}$/,
  );
});

test("同じ日の同じ人は同じ ID になる", async () => {
  const later = Date.UTC(2026, 11, 26, 14, 59);
  expect(await toAuthorId("203.0.113.5", noon, secret)).toBe(
    await toAuthorId("203.0.113.5", later, secret),
  );
});

test.each([
  ["日本時間で日付が変わる", "203.0.113.5", Date.UTC(2026, 11, 26, 15), secret],
  ["IP アドレスが違う", "203.0.113.6", noon, secret],
  ["鍵が違う", "203.0.113.5", noon, "other"],
])("%sと別の ID になる", async (_, ip, now, key) => {
  expect(await toAuthorId(ip, now, key)).not.toBe(
    await toAuthorId("203.0.113.5", noon, secret),
  );
});

test.each([
  ["2001:db8:1:2:aaaa::1", "2001:0db8:0001:0002:bbbb:0:0:2", true],
  ["2001:db8::1", "2001:db8:0:0:1::", true],
  ["2001:db8:1:2::1", "2001:db8:1:3::1", false],
])("%s と %s は同じ回線か: %s", async (a, b, same) => {
  const [first, second] = await Promise.all(
    [a, b].map((ip) => toAuthorId(ip, noon, secret)),
  );
  expect(first === second).toBe(same);
});
