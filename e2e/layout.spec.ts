import { LISTS } from "../src/content";
import { expect, test } from "./game-page";

const VIEWPORTS = {
  desktop: { width: 1280, height: 800 },
  mobile: { width: 375, height: 812 },
};

for (const [name, viewport] of Object.entries(VIEWPORTS)) {
  test.describe(name, () => {
    test.use({ viewport });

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

        await game.finishList();
      }

      // Kept in test-results/ for a visual check; nothing is compared with it.
      await game.checkboxes.first().click();
      await game.page.screenshot({ path: testInfo.outputPath("list.png") });
    });
  });
}
