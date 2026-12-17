import { expect, test } from "@playwright/test";

test("ホームに名前と Activity が表示される", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { level: 1, name: "nkoji" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: /Activity/ })).toBeVisible();
});

test("ホームから Blog の記事を開ける", async ({ page }) => {
  await test.step("ナビから Blog の一覧へ移動する", async () => {
    await page.goto("/");
    await page.getByRole("link", { name: "Blog", exact: true }).click();
    await expect(page).toHaveURL("/blog");
  });

  await test.step("一覧の最初の記事を開く", async () => {
    const title = page.getByRole("main").getByRole("heading", { level: 2 });
    const text = await title.first().innerText();
    await title.first().click();
    await expect(page).toHaveURL(/\/blog\/.+/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(text);
  });
});

test("古い URL の /works はホームの Activity へ移動する", async ({ page }) => {
  await page.goto("/works");

  await expect(page).toHaveURL("/#activity");
});
