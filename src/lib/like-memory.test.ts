import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import {
  forgetLikes,
  hasLiked,
  recallLikes,
  rememberLiked,
  rememberLikes,
} from "./like-memory";

function deny() {
  throw new Error("denied");
}

function createStorage() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  };
}

beforeEach(() => {
  vi.stubGlobal("sessionStorage", createStorage());
  vi.stubGlobal("localStorage", createStorage());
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
  const denied = { getItem: deny, setItem: deny, removeItem: deny };
  vi.stubGlobal("sessionStorage", denied);
  vi.stubGlobal("localStorage", denied);
  expect(() => rememberLikes("a", 1)).not.toThrow();
  expect(recallLikes("a")).toBeNull();
  expect(() => forgetLikes("a")).not.toThrow();
  expect(() => rememberLiked("a")).not.toThrow();
  expect(hasLiked("a")).toBe(false);
});

test("いいねした記事を覚える", () => {
  rememberLiked("a");
  expect(hasLiked("a")).toBe(true);
  expect(hasLiked("b")).toBe(false);
});
