import { expect, test } from "./game-page";

const ROOT = "A pen that works";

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

test("the points for upgrades grow with every one that is bought", async ({ game }) => {
  await game.open("/?debug");
  await game.getUpgrades([
    ROOT,
    "Office comforts",
    "Unfair advantages",
    "Special orders",
    "Career growth",
    "Loyalty card",
  ]);
  await game.shopButton.click();
  const card = game.upgrade("Loyalty card");
  await expect(card).toContainText("+1");
  await game.upgrade("Office comforts").click();
  await game.upgrade("Office comforts").click();
  await expect(card).toContainText("+2");

  await game.statsButton.click();
  // 1 to start with, 1 for the pen, 3 + 2 + 3 + 4 for the arm, and 2 for having 8 upgrades.
  await expect(game.page.getByRole("region", { name: "Stats" })).toHaveText(
    "16 points per checkbox"
  );
});
