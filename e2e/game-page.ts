import { test as base, expect, type Locator, type Page } from "@playwright/test";
import { LIST_EXIT_MS } from "../src/core/rules";

export class GamePage {
  readonly points: Locator;
  readonly card: Locator;
  readonly title: Locator;
  readonly checkboxes: Locator;

  constructor(readonly page: Page) {
    this.points = page.locator("#points");
    this.card = page.locator("#list-slot > section");
    this.title = page.getByRole("heading", { level: 1 });
    this.checkboxes = page.getByRole("checkbox");
  }

  async open(): Promise<void> {
    await this.page.goto("/");
    await expect(this.card).toBeVisible();
  }

  /** Opens the game with its clock stopped: time only passes through passTime. */
  async openPaused(): Promise<void> {
    await this.page.clock.install({ time: 0 });
    await this.open();
    await this.page.clock.pauseAt(60_000);
  }

  async passTime(ms: number): Promise<void> {
    await this.page.clock.runFor(ms);
  }

  async listTitle(): Promise<string> {
    const text = await this.title.innerText();
    return text.replace(/\s*\(\+\d+ pts\)$/, "");
  }

  async checkAll(): Promise<void> {
    for (const checkbox of await this.checkboxes.all()) await checkbox.click();
  }

  /** Completes the list and waits for the next one. Needs openPaused. */
  async finishList(): Promise<void> {
    await this.checkAll();
    await this.passTime(LIST_EXIT_MS + 100);
    await expect(this.card).not.toContainClass("leaving");
  }
}

/** Provides the game page, and fails any test during which the browser reports an error. */
export const test = base.extend<{ game: GamePage }>({
  game: async ({ page }, use) => {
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
