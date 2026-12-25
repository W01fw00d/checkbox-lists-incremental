import { expect, test, type GamePage } from "./game-page";

const ROOT = "A pen that works";

const dialog = (game: GamePage) => game.page.getByRole("dialog", { name: "Delete saved data?" });

async function openDialog(game: GamePage): Promise<void> {
  await game.optionsButton.click();
  await game.page.getByRole("button", { name: "Delete saved data" }).click();
  await expect(dialog(game)).toBeVisible();
}

test("checks and purchases are still there after a reload", async ({ game }) => {
  await game.openPaused();
  await game.finishList();
  await game.shopButton.click();
  await game.upgrade(ROOT).click();
  await game.page.reload();
  await expect(game.points).toHaveText("0");
  await game.shopButton.click();
  await expect(game.upgrade(ROOT)).toContainText("Owned");

  await game.listsButton.click();
  const title = await game.listTitle();
  await game.checkboxes.nth(2).click();
  await game.page.reload();
  await expect(game.points).toHaveText("2");
  await expect(game.title).toContainText(title);
  await expect(game.checkboxes.nth(2)).toBeChecked();
  await expect(game.card.locator("input:checked")).toHaveCount(1);
});

test("starts a new game when the saved data is damaged", async ({ game }) => {
  await game.open();
  await game.checkboxes.first().click();
  await game.page.evaluate(() => {
    for (const key of Object.keys(localStorage)) localStorage.setItem(key, "{oops");
  });
  await game.page.reload();
  await expect(game.points).toHaveText("0");
  await expect(game.checkboxes).toHaveCount(5);
});

test("can be played when the browser blocks storage", async ({ game }) => {
  await game.page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get: () => {
        throw new DOMException("Blocked", "SecurityError");
      },
    })
  );
  await game.open();
  await game.checkboxes.first().click();
  await expect(game.points).toHaveText("1");
});

test("cancelling the dialog keeps the saved data", async ({ game }) => {
  await game.open();
  await game.checkboxes.first().click();

  await openDialog(game);
  await dialog(game).getByRole("button", { name: "Cancel" }).click();
  await expect(dialog(game)).toBeHidden();
  await openDialog(game);
  await game.page.keyboard.press("Escape");
  await expect(dialog(game)).toBeHidden();

  await expect(game.points).toHaveText("1");
  await game.page.reload();
  await expect(game.points).toHaveText("1");
});

test("confirming the dialog deletes everything", async ({ game }, testInfo) => {
  await game.openPaused();
  await game.finishList();
  await game.shopButton.click();
  await game.upgrade(ROOT).click();
  await game.listsButton.click();
  await game.checkboxes.first().click();

  await game.optionsButton.click();
  await game.page.screenshot({ path: testInfo.outputPath("options.png") });
  await openDialog(game);
  await game.page.screenshot({ path: testInfo.outputPath("dialog.png") });
  await dialog(game).getByRole("button", { name: "Delete" }).click();
  await expect(dialog(game)).toBeHidden();

  const expectNewGame = async () => {
    await expect(game.points).toHaveText("0");
    await game.shopButton.click();
    await expect(game.upgrades).toHaveCount(1);
    await game.listsButton.click();
    await expect(game.card.locator("input:checked")).toHaveCount(0);
  };
  await expectNewGame();
  await game.page.reload();
  await expectNewGame();
});

test("Tab stays inside the dialog, starting at the safe choice", async ({ game }) => {
  await game.open();
  await openDialog(game);
  const cancel = dialog(game).getByRole("button", { name: "Cancel" });
  const confirm = dialog(game).getByRole("button", { name: "Delete" });

  await expect(cancel).toBeFocused();
  for (const stop of [confirm, cancel]) {
    await game.page.keyboard.press("Tab");
    await expect(stop).toBeFocused();
  }
  await game.page.keyboard.press("Shift+Tab");
  await expect(confirm).toBeFocused();
});
