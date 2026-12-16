import { LISTS } from "../src/content/lists";
import { LIST_EXIT_MS } from "../src/core/rules";
import { expect, test } from "./game-page";

test("starts at 0 points with an unchecked list that shows its bonus", async ({ game }) => {
  await game.open();

  await expect(game.points).toHaveText("0");
  await expect(game.checkboxes).toHaveCount(5);
  await expect(game.page.locator("input:checked")).toHaveCount(0);
  await expect(game.title).toContainText("(+5 pts)");
  expect(LISTS.map(({ title }) => title)).toContain(await game.listTitle());
});

test("gives a point for clicking a checkbox or its text", async ({ game }) => {
  await game.open();

  await game.checkboxes.nth(0).click();
  await expect(game.points).toHaveText("1");
  await game.card.locator("label span").nth(1).click();
  await expect(game.checkboxes.nth(1)).toBeChecked();
  await expect(game.points).toHaveText("2");
});

test("doesn't uncheck a box or give points for it again", async ({ game }) => {
  await game.open();

  const checkbox = game.checkboxes.first();
  await checkbox.click();
  // Forced because Playwright refuses to click aria-disabled controls, unlike a real mouse.
  await checkbox.click({ force: true });
  await game.card.locator("label span").first().click({ force: true });
  await expect(checkbox).toBeChecked();
  await expect(game.points).toHaveText("1");
});

test("gives the bonus and replaces a completed list, in real time", async ({ game }) => {
  await game.open();
  const firstTitle = await game.listTitle();

  await game.checkAll();
  await expect(game.points).toHaveText("10");
  await expect(game.title).not.toContainText(firstTitle);
  await expect(game.checkboxes).toHaveCount(5);
  await expect(game.page.locator("input:checked")).toHaveCount(0);
  await expect(game.points).toHaveText("10");
});

test("fades a completed list out before replacing it", async ({ game }) => {
  await game.openPaused();
  const firstTitle = await game.listTitle();

  await game.checkAll();
  await game.passTime(LIST_EXIT_MS - 100);
  await expect(game.title).toContainText(firstTitle);
  await expect(game.card).toHaveCSS("animation-name", "leave");
  await expect(game.card).toHaveCSS("animation-duration", `${LIST_EXIT_MS / 1000}s`);

  await game.passTime(200);
  await expect(game.title).not.toContainText(firstTitle);
  await expect(game.card).toHaveCSS("animation-name", "arrive");
});

test("shows every list once per round, in a new order each round", async ({ game }) => {
  await game.openPaused();
  const rounds: string[][] = [[], []];
  let expectedPoints = 0;

  for (const round of rounds) {
    for (const _ of LISTS) {
      round.push(await game.listTitle());
      expectedPoints += 2 * (await game.checkboxes.count());
      await game.finishList();
      await expect(game.points).toHaveText(expectedPoints.toLocaleString("en"));
    }
  }

  const [first = [], second = []] = rounds;
  const allTitles = LISTS.map(({ title }) => title).sort();
  expect([...first].sort()).toEqual(allTitles);
  expect([...second].sort()).toEqual(allTitles);
  expect(second[0]).not.toBe(first.at(-1));
  expect(second).not.toEqual(first); // Equal by chance about once in 3 million runs.
});
