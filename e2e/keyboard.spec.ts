import { expect, test } from "./game-page";

test("Tab wraps from the last checkbox to the first", async ({ game }) => {
  await game.open();

  for (const index of [0, 1, 2, 3, 4, 0, 1]) {
    await game.page.keyboard.press("Tab");
    await expect(game.checkboxes.nth(index)).toBeFocused();
  }
});

test("Shift+Tab wraps from the first checkbox to the last", async ({ game }) => {
  await game.open();

  for (const index of [4, 3, 2, 1, 0, 4]) {
    await game.page.keyboard.press("Shift+Tab");
    await expect(game.checkboxes.nth(index)).toBeFocused();
  }
});

test("a list can be completed with the keyboard, and focus moves to the next", async ({ game }) => {
  await game.open();
  const firstTitle = await game.listTitle();

  for (let i = 0; i < 5; i++) {
    await game.page.keyboard.press("Tab");
    await game.page.keyboard.press("Space");
  }
  await expect(game.points).toHaveText("10");
  await expect(game.title).not.toContainText(firstTitle);
  await expect(game.checkboxes.first()).toBeFocused();

  await game.page.keyboard.press("Shift+Tab");
  await expect(game.checkboxes.last()).toBeFocused();
});
