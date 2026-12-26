import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { forgetLikes, recallLikes, rememberLikes } from "./like-memory";

function deny() {
  throw new Error("denied");
}

beforeEach(() => {
  const items = new Map<string, string>();
  vi.stubGlobal("sessionStorage", {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test("記事ごとに合計を覚えて、忘れられる", () => {
  rememberLikes("a", 12);
  rememberLikes("b", 5);
  forgetLikes("b");
  expect(recallLikes("a")).toBe(12);
  expect(recallLikes("b")).toBeNull();
});

test("壊れた値は使わない", () => {
  sessionStorage.setItem("likes:a", "abc");
  expect(recallLikes("a")).toBeNull();
});

test("保存領域を使えなくてもエラーにしない", () => {
  vi.stubGlobal("sessionStorage", {
    getItem: deny,
    setItem: deny,
    removeItem: deny,
  });
  expect(() => rememberLikes("a", 1)).not.toThrow();
  expect(recallLikes("a")).toBeNull();
  expect(() => forgetLikes("a")).not.toThrow();
});
