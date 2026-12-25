import { QUOTES } from "../src/content";
import { expect, test } from "./game-page";

test.use({ lists: "hardest" }); // Every list has a quote.

test("clicking a quote saves it to its page, between gaps", async ({ game }, testInfo) => {
  await game.open();
  const page = game.page.getByRole("region", { name: "Quotes" });
  const story = page.getByRole("listitem");
  const quote = game.card.getByRole("button", { name: QUOTES[0]!.text });
  await expect(quote).toBeVisible();
  await game.quotesButton.click();
  await expect(story).toHaveText(QUOTES.map(() => "…"));

  await game.listsButton.click();
  await quote.click();
  await expect(quote).toHaveAttribute("aria-disabled", "true");
  await expect(game.points).toHaveText("0");
  await game.page.screenshot({ path: testInfo.outputPath("quote.png") });

  await game.page.reload();
  await game.quotesButton.click();
  await expect(story).toHaveText(QUOTES.map(({ text }, index) => (index === 0 ? text : "…")));
  await expect(page).toContainText("1 of 20 quotes");
  await game.page.screenshot({ path: testInfo.outputPath("story.png") });
});
