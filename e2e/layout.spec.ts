import { LISTS } from "../src/content";
import { expect, test } from "./game-page";

const VIEWPORTS = {
  desktop: { width: 1280, height: 800 },
  mobile: { width: 375, height: 812 },
};

for (const [name, viewport] of Object.entries(VIEWPORTS)) {
  test.describe(name, () => {
    test.use({ viewport });

    test("the points of a list stay on the right, centered on its title", async ({ game }) => {
      await game.page.emulateMedia({ reducedMotion: "reduce" });
      await game.open();
      const [title, reward] = await Promise.all(
        ["h1 > span:first-child", ".reward"].map((css) => game.card.locator(css).boundingBox())
      );
      const heading = (await game.title.boundingBox())!;
      expect(title!.x + title!.width).toBeLessThan(reward!.x);
      expect(reward!.x + reward!.width).toBeCloseTo(heading.x + heading.width, 0);
      expect(reward!.y + reward!.height / 2).toBeCloseTo(title!.y + title!.height / 2, 0);
    });

    test("every list fits on screen", async ({ game }, testInfo) => {
      // Skips the entrance animation, which moves the card while it is measured.
      await game.page.emulateMedia({ reducedMotion: "reduce" });
      await game.openPaused();

      for (const _ of LISTS) {
        await expect(game.points).toBeInViewport({ ratio: 1 });
        await expect(game.card, await game.listTitle()).toBeInViewport({ ratio: 1 });
        const overflow = await game.page.evaluate(() => {
          const { scrollWidth, clientWidth } = document.documentElement;
          return scrollWidth - clientWidth;
        });
        expect(overflow, "horizontal overflow").toBe(0);
        const titleOverflow = await game.title.evaluate((h1) => h1.scrollWidth - h1.clientWidth);
        expect(titleOverflow, `overflow of "${await game.listTitle()}"`).toBe(0);

        await game.finishList();
      }

      // Kept in test-results/ for a visual check; nothing is compared with it.
      await game.checkboxes.first().click();
      await game.page.screenshot({ path: testInfo.outputPath("list.png") });
    });
  });
}
