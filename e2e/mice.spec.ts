import { QUOTES } from "../src/content";
import { MOUSE_CLICK_MS } from "../src/core";
import { expect, test } from "./game-page";

const MICE = ["A pen that works", "Automatic mice", "Automatic mice"];

test("mice move to their boxes and click them, also from other pages", async ({
  game,
}, testInfo) => {
  await game.openPaused("/?debug");
  await game.getUpgrades(MICE);
  // The list slides in by the clock of the browser, which is not the one that is stopped.
  await game.card.evaluate((card) => Promise.all(card.getAnimations().map((a) => a.finished)));
  await game.passTime(MOUSE_CLICK_MS - 200);
  const mice = game.page.locator(".mouse");
  await expect(mice).toHaveCount(2);
  await expect(game.card.locator("input:checked")).toHaveCount(0);
  await game.page.screenshot({ path: testInfo.outputPath("mice.png") });

  // The tip of each mouse is on a box, and not the same one.
  const tips = await mice.evaluateAll((elements) =>
    elements.map((element) => {
      const { x, y, width } = element.getBoundingClientRect();
      const tip = { x: x + (width * 3) / 24 + 1, y: y + (width * 2) / 24 + 1 };
      const boxes = [...document.querySelectorAll(".card input")];
      return boxes.indexOf(document.elementFromPoint(tip.x, tip.y)!);
    })
  );
  expect(tips).not.toContain(-1);
  expect(new Set(tips).size).toBe(2);

  await game.passTime(400);
  await expect(game.card.locator("input:checked")).toHaveCount(2);
  await expect(game.points).toHaveText("4");
  await expect(game.particles).toHaveText(["+2", "+2"]);

  await game.shopButton.click();
  await game.passTime(MOUSE_CLICK_MS);
  await expect(game.points).toHaveText("8");
  await game.passTime(5000); // Saves now and then.
  const saved = await game.points.innerText();
  await game.page.reload();
  expect(Number(saved)).toBeGreaterThan(8);
  expect(Number(await game.points.innerText())).toBeGreaterThanOrEqual(8);
});

test.describe("with a quote on the list", () => {
  test.use({ lists: "hardest" });

  test("a mouse moves to the quote first, and saves it", async ({ game }) => {
    await game.openPaused("/?debug");
    await game.getUpgrades([
      "A pen that works",
      "Bigger checkboxes",
      "Gravity",
      "Automatic mice",
      "Mice in a queue",
      "Book club for mice",
    ]);
    await game.card.evaluate((card) => Promise.all(card.getAnimations().map((a) => a.finished)));
    const quote = game.card.getByRole("button", { name: QUOTES[0]!.text });
    await game.passTime(MOUSE_CLICK_MS - 200);
    const box = (await quote.boundingBox())!;
    const mouse = (await game.page.locator(".mouse").boundingBox())!;
    expect(mouse.x).toBeGreaterThan(box.x);
    expect(mouse.y).toBeGreaterThan(box.y);
    expect(mouse.y).toBeLessThan(box.y + box.height);

    await game.passTime(400);
    await expect(quote).toBeHidden();
    await game.passTime(5000); // Saves now and then.
    await game.page.reload();
    await game.quotesButton.click();
    await expect(game.page.getByRole("region", { name: "Quotes" })).toContainText(QUOTES[0]!.text);
  });
});
