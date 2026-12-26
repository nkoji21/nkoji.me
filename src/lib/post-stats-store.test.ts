import { likes } from "@schema";
import { afterAll, beforeAll, beforeEach, expect, test } from "vite-plus/test";
import { db } from "void/db";
import { createTestEnv, type TestEnv } from "void/testing";

import { addView, listPostStats } from "./post-stats-store";

let env: TestEnv;
beforeAll(async () => {
  env = await createTestEnv();
});
beforeEach(() => env.reset());
afterAll(() => env.dispose());

test("いいねと表示がない記事は 0 を返す", async () => {
  await env.run(async () => {
    expect(await listPostStats(["a"])).toEqual({ a: { likes: 0, views: 0 } });
  });
});

test("記事ごとにいいねと表示をまとめ、頼まれた記事だけを返す", async () => {
  await env.run(async () => {
    await db.insert(likes).values({ slug: "a", count: 3 });
    await addView("a");
    await addView("b");
    await addView("draft");
    expect(await listPostStats(["a", "b"])).toEqual({
      a: { likes: 3, views: 1 },
      b: { likes: 0, views: 1 },
    });
  });
});

test("同時に見られても数え漏れない", async () => {
  await env.run(async () => {
    await Promise.all(Array.from({ length: 10 }, () => addView("a")));
    expect((await listPostStats(["a"])).a.views).toBe(10);
  });
});
