import { expect, test } from "vite-plus/test";

import { toRollingDigits } from "./rolling-digits";

const changedPlaces = (total: number) =>
  toRollingDigits(total)
    .filter(({ digit, previous }) => digit !== previous)
    .map(({ place }) => place);

test("1 つ増えて変わった桁だけが動く", () => {
  expect(changedPlaces(128)).toEqual([1]);
  expect(changedPlaces(130)).toEqual([2, 1]);
});

test("桁が増えたときは、新しい桁の前を空白にする", () => {
  expect(toRollingDigits(10)).toEqual([
    { place: 2, digit: "1", previous: " " },
    { place: 1, digit: "0", previous: "9" },
  ]);
});
