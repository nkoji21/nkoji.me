import { comments } from "@schema";
import { afterAll, beforeAll, beforeEach, expect, test } from "vite-plus/test";
import { and, db, eq } from "void/db";
import { createTestEnv, type TestEnv } from "void/testing";

import { addComment, listComments } from "./comment-store";

let env: TestEnv;
beforeAll(async () => {
  env = await createTestEnv();
});
beforeEach(() => env.reset());
afterAll(() => env.dispose());

const add = (slug: string, body: string) =>
  addComment({ slug, body, authorId: "abcdefgh", createdAt: 1 });

test("記事ごとに 1 から番号を付ける", async () => {
  await env.run(async () => {
    expect(await add("a", "1")).toBe(1);
    expect(await add("a", "2")).toBe(2);
    expect(await add("b", "1")).toBe(1);
    expect((await listComments("a")).map(({ number }) => number)).toEqual([
      1, 2,
    ]);
  });
});

test("同時に書き込んでも番号が重ならない", async () => {
  await env.run(async () => {
    const numbers = await Promise.all(
      Array.from({ length: 10 }, (_, i) => add("a", String(i))),
    );
    expect(new Set(numbers).size).toBe(10);
  });
});

test("消したコメントは番号だけを返し、次の番号はずれない", async () => {
  await env.run(async () => {
    await add("a", "1");
    await add("a", "2");
    await db
      .update(comments)
      .set({ body: null })
      .where(and(eq(comments.slug, "a"), eq(comments.number, 2)));
    expect((await listComments("a"))[1]).toEqual({ number: 2, deleted: true });
    expect(await add("a", "3")).toBe(3);
  });
});

test("SQL を書き込んでも文字のまま残る", async () => {
  await env.run(async () => {
    const body = "'); DROP TABLE comments; --";
    await add("a", body);
    expect((await listComments("a"))[0]).toMatchObject({ body });
  });
});
