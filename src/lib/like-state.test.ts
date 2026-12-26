import { expect, test } from "vite-plus/test";

import {
  displayedTotal,
  INITIAL_LIKE_STATE,
  type LikeAction,
  likeReducer,
} from "./like-state";

const totalAfter = (...actions: LikeAction[]) =>
  displayedTotal(actions.reduce(likeReducer, INITIAL_LIKE_STATE));

test("件数がわかるまでは何も出さない", () => {
  expect(totalAfter()).toBeNull();
});

test("覚えていた合計より古い件数が届いても減らさない", () => {
  expect(
    totalAfter({ type: "loaded", total: 106 }, { type: "loaded", total: 96 }),
  ).toBe(106);
});

test("保存が終わっても、画面の数は変わらない", () => {
  const pressed: LikeAction[] = [
    { type: "loaded", total: 96 },
    { type: "liked" },
    { type: "liked" },
  ];
  expect(totalAfter(...pressed)).toBe(98);
  expect(totalAfter(...pressed, { type: "saved", total: 98, count: 2 })).toBe(
    98,
  );
});

test("保存に失敗した分だけを戻す", () => {
  expect(
    totalAfter(
      { type: "loaded", total: 96 },
      { type: "liked" },
      { type: "liked" },
      { type: "failed", count: 1 },
    ),
  ).toBe(97);
});
