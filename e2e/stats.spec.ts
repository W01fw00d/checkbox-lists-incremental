import { expect, test } from "./game-page";

test("the stats screen shows the points per checkbox, upgrades included", async ({
  game,
}, testInfo) => {
  await game.openPaused();
  const stats = game.page.getByRole("region", { name: "Stats" });
  await expect(stats).toBeHidden();

  await game.statsButton.click();
  await expect(stats).toHaveText("1 point per checkbox");
  await expect(game.card).toBeHidden();

  await game.listsButton.click();
  await game.finishList();
  await game.shopButton.click();
  await expect(stats).toBeHidden();
  await game.upgrades.first().click();

  await game.statsButton.click();
  await expect(stats).toHaveText("2 points per checkbox");
  await game.page.screenshot({ path: testInfo.outputPath("stats.png") });
});
