import { TRAPS } from "../src/content";
import { expect, test } from "./game-page";

const ROOT = "A pen that works";
const RED_PEN = "Teacher's red pen";
const BIGGER = "Bigger checkboxes";
const COLLAPSE = "Gravity";
const COLLAPSE_BOXES = "Pocket gravity";
const SKIP = "Tab key with ambition";

const LOSS_COLOR = "rgb(179, 38, 30)";

test("Tab skips the checked items once the upgrade is bought", async ({ game }) => {
  await game.open("/?debug");
  await game.getUpgrades([ROOT, SKIP]);
  const boxes = await game.checkboxes.all();
  await boxes[0]!.click();
  await boxes[2]!.click();

  // Goes back past the first item, which is checked, and out of the list.
  await game.page.keyboard.press("Shift+Tab");
  await expect(boxes[1]!).toBeFocused();
  await game.page.keyboard.press("Shift+Tab");
  await expect(game.page.getByRole("button", { name: "Dev options" })).toBeFocused();
  for (const box of [boxes[1]!, boxes[3]!, boxes[4]!]) {
    await game.page.keyboard.press("Tab");
    await expect(box).toBeFocused();
  }
});

test("checked items collapse, so the next one is under the mouse", async ({ game }) => {
  await game.openPaused("/?debug");
  await game.getUpgrades([ROOT, BIGGER, COLLAPSE]);
  const texts = await game.page.getByRole("listitem").allInnerTexts();
  const { x, y, width, height } = (await game.checkboxes.first().boundingBox())!;
  await game.page.mouse.move(x + width / 2, y + height / 2);

  for (let left = 5; left > 1; left--) {
    await expect(game.page.getByRole("listitem")).toHaveText(texts.slice(-left));
    await game.page.mouse.down();
    await game.page.mouse.up();
  }
  await game.page.mouse.down();
  await game.page.mouse.up();
  await expect(game.card).toContainClass("leaving");
  await expect(game.checkboxes, "the last tick is seen").toBeChecked();
});

test("focus moves on when the focused item collapses", async ({ game }) => {
  await game.openPaused("/?debug");
  await game.getUpgrades([ROOT, BIGGER, COLLAPSE]);
  const texts = await game.page.getByRole("listitem").allInnerTexts();
  const focused = game.page.getByRole("listitem").filter({ has: game.page.locator(":focus") });

  await game.checkboxes.nth(3).focus();
  for (const next of [4, 0, 1, 2]) {
    await game.page.keyboard.press("Space");
    await expect(focused).toHaveText(texts[next]!);
  }
});

test.describe("in the hardest lists", () => {
  test.use({ lists: "hardest" });

  test("the boxes of an item collapse, so the next one is under the mouse", async ({
    game,
  }, testInfo) => {
    // Skips the entrance animation, which moves the card while it is measured.
    await game.page.emulateMedia({ reducedMotion: "reduce" });
    await game.openPaused("/?debug");
    await game.getUpgrades([ROOT, BIGGER, COLLAPSE, COLLAPSE_BOXES]);
    const row = game.page.getByRole("listitem").nth(2); // After a quote and the trap.
    const next = game.page.getByRole("listitem").nth(3);
    const boxes = row.getByRole("checkbox");
    await expect(boxes).toHaveCount(3);
    const { x, y, width, height } = (await boxes.first().boundingBox())!;
    await game.page.mouse.move(x + width / 2, y + height / 2);
    const nextText = await next.innerText();

    for (const left of [2, 1]) {
      await game.page.mouse.down();
      await game.page.mouse.up();
      await expect(boxes).toHaveCount(left);
      expect(await boxes.first().boundingBox()).toEqual({ x, y, width, height });
      await expect(boxes.first()).toBeFocused();
      if (left === 2) await game.page.screenshot({ path: testInfo.outputPath("boxes.png") });
    }
    // Then the whole item goes, and the next one takes its place.
    await game.page.mouse.down();
    await game.page.mouse.up();
    await expect(row).toHaveText(nextText);
    await expect(boxes).toHaveCount(3);
    await game.page.keyboard.press("Space");
    await expect(boxes).toHaveCount(2);
  });

  test("only the trap is painted red, once the upgrade is bought", async ({ game }) => {
    await game.open("/?debug");
    const trap = game.page.getByRole("listitem").filter({ hasText: TRAPS[0] }).locator(".row");
    await expect(trap).not.toHaveCSS("color", LOSS_COLOR);
    await game.getUpgrades([ROOT, RED_PEN]);
    await expect(trap).toHaveCSS("color", LOSS_COLOR);
    const other = game.page.getByRole("listitem").nth(2).locator(".row");
    await expect(other).not.toHaveCSS("color", LOSS_COLOR);
  });
});
