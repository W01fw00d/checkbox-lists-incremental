import { test as base, expect, type Locator, type Page } from "@playwright/test";
import { TRAPS, upgradeLevels, UPGRADES } from "../src/content";
import { LIST_EXIT_MS } from "../src/core";

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const TRAP = new RegExp(TRAPS.map(escapeRegExp).join("|"));

/** The title of every upgrade, repeated for each of its levels, in an order that can be bought. */
export const EVERY_LEVEL = UPGRADES.flatMap((upgrade) =>
  upgradeLevels(upgrade).map(() => upgrade.title)
);

export class GamePage {
  readonly points: Locator;
  readonly particles: Locator;
  readonly card: Locator;
  readonly title: Locator;
  readonly checkboxes: Locator;
  /** The checkboxes of the items that aren't traps. */
  readonly safeCheckboxes: Locator;
  readonly listsButton: Locator;
  readonly shopButton: Locator;
  readonly quotesButton: Locator;
  readonly achievementsButton: Locator;
  readonly statsButton: Locator;
  readonly optionsButton: Locator;
  /** The visible upgrades only. */
  readonly upgrades: Locator;

  constructor(readonly page: Page) {
    this.points = page.locator("#points");
    this.particles = page.locator(".particle");
    this.card = page.locator("#list-slot > section");
    this.title = page.getByRole("heading", { level: 1 });
    this.checkboxes = page.getByRole("checkbox");
    this.safeCheckboxes = page
      .getByRole("listitem")
      .filter({ hasNotText: TRAP })
      .getByRole("checkbox");
    this.listsButton = page.getByRole("button", { name: "Lists", exact: true });
    this.shopButton = page.getByRole("button", { name: "Shop", exact: true });
    this.quotesButton = page.getByRole("button", { name: "Quotes", exact: true });
    this.achievementsButton = page.getByRole("button", { name: "Achievements", exact: true });
    this.statsButton = page.getByRole("button", { name: "Stats", exact: true });
    this.optionsButton = page.getByRole("button", { name: "Options", exact: true });
    this.upgrades = page.locator(".upgrade:visible");
  }

  /** Everything Tab reaches after the current view. */
  get sidebarButtons(): Locator[] {
    return [
      this.listsButton,
      this.shopButton,
      this.quotesButton,
      this.achievementsButton,
      this.statsButton,
      this.optionsButton,
    ];
  }

  async open(path = "/"): Promise<void> {
    await this.page.goto(path);
    await expect(this.card).toBeVisible();
  }

  /** Opens the game with its clock stopped: time only passes through passTime. */
  async openPaused(path?: string): Promise<void> {
    await this.page.clock.install({ time: 0 });
    await this.open(path);
    await this.page.clock.pauseAt(60_000);
  }

  async passTime(ms: number): Promise<void> {
    await this.page.clock.runFor(ms);
  }

  upgrade(title: string): Locator {
    return this.upgrades.and(
      this.page.getByRole("button", { name: new RegExp(`^${escapeRegExp(title)}( \\d/\\d)?:`) })
    );
  }

  /** Buys upgrades for free, and goes back to the lists. Needs the ?debug address. */
  async getUpgrades(titles: readonly string[]): Promise<void> {
    await this.page.getByRole("button", { name: "Dev options" }).click();
    await this.page.getByRole("switch", { name: "All upgrades are free" }).check();
    await this.shopButton.click();
    for (const title of titles) await this.upgrade(title).click();
    await this.listsButton.click();
  }

  async listTitle(): Promise<string> {
    const text = await this.title.innerText();
    return text.replace(/(\s*\(\d\/\d\))?\s*\(\+\d+ pts\)$/, "");
  }

  async checkAll(): Promise<void> {
    // Always the first one left, as checked items may collapse.
    const left = this.safeCheckboxes.and(this.page.getByRole("checkbox", { checked: false }));
    for (let count = await left.count(); count > 0; count--) await left.first().click();
  }

  /** Completes the list and waits for the next one. Needs openPaused. */
  async finishList(): Promise<void> {
    const [, page = "1", pages = "1"] = /\((\d)\/(\d)\)/.exec(await this.title.innerText()) ?? [];
    for (let left = Number(pages) - Number(page) + 1; left > 0; left--) {
      await this.checkAll();
      await this.passTime(LIST_EXIT_MS + 100);
      await expect(this.card).not.toContainClass("leaving");
    }
  }
}

/** Provides the game page, and fails any test during which the browser reports an error. */
export const test = base.extend<{ game: GamePage; lists: "plain" | "hardest" }>({
  /**
   * Plain lists have no traps and one box per item, as the game deals those only for low
   * random numbers. The hardest lists have all of them, and as many pages as they can.
   */
  lists: ["plain", { option: true }],
  game: async ({ page, lists }, use) => {
    await page.addInitScript((plain) => {
      const { random } = Math;
      Math.random = () => (plain ? 0.5 + random() / 2 : 0);
    }, lists === "plain");

    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(`${message.text()} (${message.location().url})`);
    });

    await use(new GamePage(page));
    expect(errors, "browser errors").toEqual([]);
  },
});

export { expect };
