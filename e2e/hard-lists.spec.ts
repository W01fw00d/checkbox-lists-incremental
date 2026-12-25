import { TRAPS, UPGRADES } from "../src/content";
import { LIST_EXIT_MS } from "../src/core";
import { expect, test } from "./game-page";

test.use({ lists: "hardest" });

test("a trap costs points, stays checked and isn't needed to finish", async ({ game }) => {
  await game.openPaused();
  await expect(game.checkboxes).toHaveCount(1 + 5 * 3);
  await expect(game.title).toContainText("(+6 pts)");
  const trap = game.page.getByRole("checkbox", { name: TRAPS[0] });

  for (const box of (await game.safeCheckboxes.all()).slice(0, 9)) await box.click();
  await expect(game.points).toHaveText("3");
  await trap.click();
  await expect(game.points).toHaveText("1");
  await expect(game.particles.last()).toHaveText("-2");
  await expect(trap).toBeChecked();

  await game.page.reload();
  await expect(trap).toBeChecked();
  for (const box of (await game.safeCheckboxes.all()).slice(9)) await box.click();
  await expect(game.points).toHaveText("9");
  await expect(game.card).toContainClass("leaving");
});

test("an item is only done after all its boxes", async ({ game }) => {
  await game.open();
  const row = game.page.getByRole("listitem").nth(1);
  const boxes = await row.getByRole("checkbox").all();
  for (const box of boxes.reverse()) {
    await expect(row.locator("label")).not.toContainClass("done");
    await expect(game.points).toHaveText("0");
    await box.click();
  }
  await expect(row.locator("label")).toContainClass("done");
  await expect(game.points).toHaveText("1");
});

for (const [name, viewport] of Object.entries({
  desktop: { width: 1280, height: 800 },
  mobile: { width: 375, height: 812 },
})) {
  test.describe(name, () => {
    test.use({ viewport });

    test("pages follow each other, and rows check their next box", async ({ game }, testInfo) => {
      await game.page.emulateMedia({ reducedMotion: "reduce" });
      await game.openPaused("/?debug");
      await game.page.getByRole("button", { name: "Dev options" }).click();
      await game.page.getByRole("switch").click();
      await game.shopButton.click();
      for (const { title } of UPGRADES) await game.upgrade(title).click();
      await game.listsButton.click();
      await game.finishList();

      const title = await game.listTitle();
      for (const page of [1, 2, 3]) {
        await expect(game.title).toContainText(`(${page}/3)`);
        await expect(game.title).toContainText("(+48 pts)"); // 15 items and a trap, on 3 pages.
        expect(await game.listTitle()).toBe(title);
        const overflow = await game.page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        expect(overflow, "horizontal overflow").toBe(0);

        const text = game.page.getByRole("listitem").last().locator("label > span");
        for (let i = 0; i < 2; i++) await text.click();
        await game.page.screenshot({
          path: testInfo.outputPath(`page-${page}.png`),
          fullPage: true,
        });
        await expect(
          game.page.getByRole("listitem").last().getByRole("checkbox", { checked: true })
        ).toHaveCount(2);

        await game.page.evaluate(() =>
          document
            .querySelectorAll<HTMLElement>(".card li:has(input + input) input:not(:checked)")
            .forEach((box) => box.click())
        );
        await game.passTime(LIST_EXIT_MS + 100);
      }
      await expect(game.title).toContainText("(1/3)");
      expect(await game.listTitle()).not.toBe(title);
    });
  });
}
