import { expect, test } from "vite-plus/test";

import { MAX_LIKES_PER_REQUEST, parseLikeCount } from "./likes";

test.each([1, 23, MAX_LIKES_PER_REQUEST])("%d 回を受け付ける", (count) => {
  expect(parseLikeCount({ count })).toBe(count);
});

test.each([
  { count: 0 },
  { count: -1 },
  { count: 1.5 },
  { count: "5" },
  { count: MAX_LIKES_PER_REQUEST + 1 },
  { count: Number.NaN },
  {},
  [],
  null,
  "5",
])("%j を断る", (body) => {
  expect(parseLikeCount(body)).toBeNull();
});
