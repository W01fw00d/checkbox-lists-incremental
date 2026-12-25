import type { Locator } from "@playwright/test";
import { LISTS } from "../src/content";
import { expect, test, type GamePage } from "./game-page";

const TYPOS = ["A pen that works", "Half a dictionary"];

test.use({ lists: "hardest" }); // Every item has a typo, once the upgrade is bought.

/** Opens a new list with typos. Returns its first item, and its text without the typo. */
async function openTypos(
  game: GamePage,
  upgrades: string[]
): Promise<{ row: Locator; text: Locator; right: string }> {
  await game.openPaused("/?debug");
  await game.getUpgrades(upgrades);
  await game.finishList();
  const title = await game.listTitle();
  const right = LISTS.find((list) => list.title === title)!.pages[0]![0]!;
  const row = game.card.locator(".row:not(.trap)").first();
  return { row, text: row.locator(".text"), right };
}

const points = async (game: GamePage) =>
  Number((await game.points.innerText()).replaceAll(",", ""));

test("fixing a typo completes the item as soon as it is right", async ({ game }, testInfo) => {
  const { row, text, right } = await openTypos(game, [...TYPOS, "Angry proofreader"]);
  const wrong = await text.innerText();
  expect(wrong).not.toBe(right);
  await expect(row.locator(".typo")).toHaveCSS("color", "rgb(179, 38, 30)");
  await game.page.screenshot({ path: testInfo.outputPath("typos.png") });
  const before = await points(game);

  await text.click();
  await expect(text).toBeFocused();
  await game.page.keyboard.press("ControlOrMeta+A");
  await game.page.keyboard.type(right.slice(0, -1));
  await expect(row).not.toContainClass("done");
  await game.page.keyboard.type(right.slice(-1));
  await expect(row).toContainClass("done");
  await expect(text).toHaveText(right);
  await expect(row.locator("input:checked")).toHaveCount(3);
  expect(await points(game)).toBe(before + 2 * 3); // The pen gives 2 points per item.
  await expect(row.getByRole("checkbox").first()).toBeFocused();
});

test("a wrong edit is undone, and the keyboard is enough to edit", async ({ game }) => {
  const { row, text, right } = await openTypos(game, TYPOS);
  const wrong = await text.innerText();
  await expect(row.locator(".typo")).not.toHaveCSS("color", "rgb(179, 38, 30)");
  const box = row.getByRole("checkbox").first();

  await box.focus();
  await game.page.keyboard.press("Enter");
  await expect(text).toBeFocused();
  await game.page.keyboard.type(" and Greg");
  await expect(text).toHaveText(`${wrong} and Greg`);
  await game.page.keyboard.press("Escape");
  await expect(box).toBeFocused();
  await game.passTime(50);
  await expect(text).toHaveText(wrong);

  await game.page.keyboard.press("Enter");
  await game.page.keyboard.press("ControlOrMeta+A");
  await game.page.keyboard.type(right);
  await expect(row).toContainClass("done");
});

test("texts can't be edited before the upgrade", async ({ game }) => {
  await game.open();
  const text = game.card.locator(".row .text").first();
  await text.click();
  await expect(text).not.toBeFocused();
  await expect(text).toHaveAttribute("contenteditable", "false");
});
