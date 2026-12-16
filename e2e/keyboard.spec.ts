import { expect, test } from "./game-page";

test("Tab goes through the list and the sidebar, then wraps to the start", async ({ game }) => {
  await game.open();

  const stops = [...(await game.checkboxes.all()), game.listsButton, game.shopButton];
  for (const stop of [...stops, ...stops.slice(0, 2)]) {
    await game.page.keyboard.press("Tab");
    await expect(stop).toBeFocused();
  }
});

test("Shift+Tab goes through the same controls backwards", async ({ game }) => {
  await game.open();

  const stops = [...(await game.checkboxes.all()), game.listsButton, game.shopButton].reverse();
  for (const stop of [...stops, ...stops.slice(0, 2)]) {
    await game.page.keyboard.press("Shift+Tab");
    await expect(stop).toBeFocused();
  }
});

test("in the shop, Tab only reaches what is visible", async ({ game }) => {
  await game.open();
  await game.shopButton.click();

  for (const stop of [game.upgrades.first(), game.listsButton, game.shopButton]) {
    await game.page.keyboard.press("Tab");
    await expect(stop).toBeFocused();
  }
  await game.page.keyboard.press("Tab");
  await expect(game.upgrades.first()).toBeFocused();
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
  await expect(game.shopButton).toBeFocused();
});
