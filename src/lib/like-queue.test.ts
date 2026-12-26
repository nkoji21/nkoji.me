import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { createLikeQueue } from "./like-queue";
import { MAX_LIKES_PER_REQUEST } from "./likes";

type Send = (count: number) => Promise<number>;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function setup(send = vi.fn<Send>(async (count) => count)) {
  const onSaved = vi.fn<(total: number, count: number) => void>();
  const onFailed = vi.fn<(count: number) => void>();
  const queue = createLikeQueue({ send, onSaved, onFailed });
  return { queue, send, onSaved, onFailed };
}

test("連打を 1 回にまとめて送る", async () => {
  const { queue, send, onSaved } = setup();
  for (let i = 0; i < 30; i++) queue.add();
  expect(send).not.toHaveBeenCalled();

  await vi.advanceTimersByTimeAsync(1000);
  expect(send.mock.calls).toEqual([[30]]);
  expect(onSaved).toHaveBeenCalledWith(30, 30);
});

test("押し続けていても 3 秒ごとに送る", async () => {
  const { queue, send } = setup();
  for (let i = 0; i < 70; i++) {
    queue.add();
    await vi.advanceTimersByTimeAsync(100);
  }
  await vi.advanceTimersByTimeAsync(1000);

  expect(send).toHaveBeenCalledTimes(3);
  const total = send.mock.calls.reduce((sum, [count]) => sum + count, 0);
  expect(total).toBe(70);
});

test("送信を待つ間に押された分は、次にまとめて送る", async () => {
  const { queue, send } = setup(
    vi.fn<Send>(async (count) => {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return count;
    }),
  );
  queue.add();
  await vi.advanceTimersByTimeAsync(1100);
  queue.add();
  await vi.advanceTimersByTimeAsync(300);
  queue.add();
  await vi.advanceTimersByTimeAsync(2000);

  expect(send.mock.calls).toEqual([[1], [2]]);
});

test("1 回に送れる数を超えた分は分けて送る", async () => {
  const { queue, send } = setup();
  for (let i = 0; i < MAX_LIKES_PER_REQUEST + 5; i++) queue.add();
  await queue.flush();
  expect(send.mock.calls).toEqual([[MAX_LIKES_PER_REQUEST], [5]]);
});

test("分けた分は、前の送信を待たずにすぐ全部送る", () => {
  const { queue, send } = setup(vi.fn<Send>(() => new Promise(() => {})));
  for (let i = 0; i < MAX_LIKES_PER_REQUEST * 2 + 5; i++) queue.add();
  void queue.flush();
  expect(send.mock.calls).toEqual([
    [MAX_LIKES_PER_REQUEST],
    [MAX_LIKES_PER_REQUEST],
    [5],
  ]);
});

test("失敗した分だけを知らせ、送り直さない", async () => {
  const { queue, send, onSaved, onFailed } = setup(
    vi.fn<Send>(async () => {
      throw new Error("offline");
    }),
  );
  queue.add();
  queue.add();
  await vi.advanceTimersByTimeAsync(5000);

  expect(send).toHaveBeenCalledTimes(1);
  expect(onFailed).toHaveBeenCalledWith(2);
  expect(onSaved).not.toHaveBeenCalled();
});
