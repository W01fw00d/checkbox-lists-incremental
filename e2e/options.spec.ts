import { expect, test } from "./game-page";

test("mice can be told to click on typos too, once they know about them", async ({
  game,
}, testInfo) => {
  await game.open("/?debug");
  const leaveTypos = game.page.getByRole("switch", { name: "The mice leave the items with typos" });
  await game.getUpgrades(["A pen that works", "A mouse", "Half a dictionary"]);
  await game.optionsButton.click();
  await expect(leaveTypos).toBeHidden();

  await game.getUpgrades(["Mouse etiquette"]);
  await game.optionsButton.click();
  await expect(leaveTypos).toBeChecked();
  await game.page.screenshot({ path: testInfo.outputPath("options.png") });
  await leaveTypos.click();
  await expect(leaveTypos).not.toBeChecked();

  await game.page.reload();
  await game.optionsButton.click();
  await expect(leaveTypos).not.toBeChecked();
});
