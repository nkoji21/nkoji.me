import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { expect, onTestFinished, test } from "vite-plus/test";

import { toReadableName, writeImage } from "./image-file";

test.each([
  ["architecture.png", "architecture"],
  ["Service vs Jobs.PNG", "service-vs-jobs"],
  ["go_action.build.webp", "go-action-build"],
  ["image-pipeline.png", "image-pipeline"],
  ["image.png", null],
  ["Screenshot 2027-01-01 at 1.23.45 PM.png", null],
  ["スクリーンショット 2027-01-01 1.23.45.png", null],
  ["1234.png", null],
  ["../../evil.png", "evil"],
  ["", null],
])("%s のファイル名は %s", (original, expected) => {
  expect(toReadableName(original)).toBe(expected);
});

test("同じ名前でも中身が違えば上書きしない", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "image-file-"));
  onTestFinished(() => rm(directory, { recursive: true }));
  const write = (content: string) =>
    writeImage(directory, "cover.png", Buffer.from(content));

  const names = await Promise.all([write("a"), write("b")]);
  expect(new Set(names).size).toBe(2);
  expect(names).toContain("cover.webp");
  expect(await write("a")).toBe(names[0]);
  expect(await write("b")).toBe(names[1]);
  expect(await readdir(directory)).toHaveLength(2);
});
