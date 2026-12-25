import { ACHIEVEMENTS } from "../src/content";
import { expect, test } from "./game-page";

test("an achievement shows a message, and stays on its page", async ({ game }, testInfo) => {
  await game.open();
  await game.checkboxes.first().click();
  const message = game.page.getByRole("status").filter({ hasText: "Achievement: It begins" });
  await expect(message).toBeVisible();
  await game.page.screenshot({ path: testInfo.outputPath("message.png") });

  await game.page.reload();
  await expect(message).toHaveCount(0);
  await game.achievementsButton.click();
  const items = game.page.getByRole("region", { name: "Achievements" }).getByRole("listitem");
  await expect(items).toHaveCount(ACHIEVEMENTS.length);
  await expect(items.nth(0)).toContainText("Unlocked");
  await expect(items.nth(1)).toContainText("1 / 100");
  await game.page.screenshot({ path: testInfo.outputPath("page.png"), fullPage: true });
});
