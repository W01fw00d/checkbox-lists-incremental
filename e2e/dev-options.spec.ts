import { UPGRADES } from "../src/content";
import { FAST_LIST_EXIT_MS } from "../src/core";
import { expect, test, type GamePage } from "./game-page";

const devButton = (game: GamePage) => game.page.getByRole("button", { name: "Dev options" });

async function makeUpgradesFree(game: GamePage): Promise<void> {
  await devButton(game).click();
  await game.page.getByRole("switch", { name: "All upgrades are free" }).click();
}

test("the dev options are hidden from players", async ({ game }) => {
  await game.open();
  await expect(devButton(game)).toBeHidden();
});

test("upgrades can be made free, and paid again", async ({ game }, testInfo) => {
  await game.open("/?debug");
  await makeUpgradesFree(game);
  await game.page.screenshot({ path: testInfo.outputPath("dev-options.png") });

  await game.shopButton.click();
  await expect(game.upgrades.first()).toContainText("Free");
  await game.upgrades.first().click();
  await expect(game.points).toHaveText("0");
  await expect(game.particles).toHaveCount(0);
  await expect(game.upgrades.first()).toContainText("Owned");

  await makeUpgradesFree(game); // Switches it off again.
  await game.shopButton.click();
  await expect(game.upgrade("Strong coffee")).toContainText("30 pts");
  await expect(game.upgrade("Strong coffee")).toHaveAttribute("aria-disabled", "true");
});

test.describe("with every upgrade", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("rows, checkboxes and completed lists change", async ({ game }, testInfo) => {
    await game.open("/?debug");
    const small = (await game.checkboxes.first().boundingBox())!;
    const smallCard = (await game.card.boundingBox())!;
    await makeUpgradesFree(game);
    await game.shopButton.click();
    for (const { title } of UPGRADES) await game.upgrade(title).click();
    await game.listsButton.click();

    const big = (await game.checkboxes.first().boundingBox())!;
    expect(big.width).toBeGreaterThan(small.width);
    expect((await game.card.boundingBox())!.width).toBe(smallCard.width);

    const row = game.card.getByRole("listitem").first();
    const { width, height } = (await row.boundingBox())!;
    await row.click({ position: { x: width - 5, y: height / 2 } });
    await expect(game.checkboxes.first()).toBeChecked();
    await game.page.screenshot({ path: testInfo.outputPath("upgraded.png") });

    // Read in the page, as the list is gone too soon to ask from here.
    const exit = await game.page.evaluate(() => {
      document.querySelectorAll<HTMLElement>(".card input:not(:checked)").forEach((b) => b.click());
      return getComputedStyle(document.querySelector(".card")!).animationDuration;
    });
    expect(exit).toBe(`${FAST_LIST_EXIT_MS / 1000}s`);
  });
});
