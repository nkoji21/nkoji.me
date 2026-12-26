import matter from "gray-matter";
import { expect, test } from "vite-plus/test";

import { setField } from "./frontmatter";

const FRONTMATTER = "---\ntitle: 元の題\ndate: 2026-12-26\n---\n\n";

test.each([
  "新しい題",
  "Go: 並行処理の話",
  '「引用」と "quote"',
  "# から始まる題",
  "true",
  "$& を含む題",
])("%s を YAML として読み戻せる", (title) => {
  const updated = setField(FRONTMATTER, "title", title);
  expect(matter(updated).data.title).toBe(title);
  expect(updated).toContain("date: 2026-12-26\n");
});

test("ない項目は足し、空にした項目は消す", () => {
  const added = setField(FRONTMATTER, "description", "説明");
  expect(matter(added).data.description).toBe("説明");
  expect(setField(added, "description", "")).toBe(FRONTMATTER);
});
