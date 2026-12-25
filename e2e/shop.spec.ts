import { upgradeLevels, UPGRADES } from "../src/content";
import { EVERY_LEVEL, expect, test, type GamePage } from "./game-page";

const ROOT = "A pen that works";

/** The space between the two closest upgrades, in pixels. Negative if they overlap. */
function smallestGap(game: GamePage): Promise<number> {
  return game.upgrades.evaluateAll((upgrades) => {
    const circles = upgrades.map((upgrade) => upgrade.getBoundingClientRect());
    const gaps = circles.flatMap((a, i) =>
      circles.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y) - a.width)
    );
    return Math.min(...gaps);
  });
}

test("the sidebar switches between the lists and the shop", async ({ game }) => {
  await game.open();
  await expect(game.upgrades).toHaveCount(0);

  await game.shopButton.click();
  await expect(game.card).toBeHidden();
  await expect(game.upgrades).toHaveCount(1);
  await expect(game.points).toBeVisible();

  await game.listsButton.click();
  await expect(game.card).toBeVisible();
  await expect(game.upgrades).toHaveCount(0);
});

test("an upgrade that is too expensive can't be bought", async ({ game }) => {
  await game.open();
  await game.checkboxes.first().click();
  await game.shopButton.click();

  // Forced because Playwright refuses to click aria-disabled controls, unlike a real mouse.
  await game.upgrade(ROOT).click({ force: true });
  await expect(game.points).toHaveText("1");
  await expect(game.upgrades).toHaveCount(1);
});

test("a yellow point on the shop button tells when an upgrade can be bought", async ({
  game,
}, testInfo) => {
  await game.openPaused();
  const notice = game.shopButton.locator(".notice");
  await expect(notice).toBeHidden();
  await game.finishList();
  await expect(notice).toBeVisible();
  await expect(game.shopButton).toHaveAccessibleDescription("An upgrade can be bought");
  await game.page.screenshot({ path: testInfo.outputPath("notice.png") });

  await game.shopButton.click();
  await expect(notice).toBeVisible();
  await game.page.screenshot({ path: testInfo.outputPath("notice-in-shop.png") });
  await game.upgrade(ROOT).click();
  await expect(notice, "nothing else is cheap enough").toBeHidden();
  await expect(game.shopButton).toHaveAccessibleDescription("");
});

test("buying costs points, reveals more upgrades and improves checkboxes", async ({ game }) => {
  await game.openPaused();
  await game.finishList();
  await game.shopButton.click();

  await game.upgrade(ROOT).click();
  await expect(game.points).toHaveText("0");
  await expect(game.upgrade(ROOT)).toContainText("Owned");
  await expect(game.upgrades).toHaveCount(8);

  await game.listsButton.click();
  await game.checkboxes.first().click();
  await expect(game.points).toHaveText("2");
});

test("an upgrade with levels is bought several times, and describes the next one", async ({
  game,
}, testInfo) => {
  await game.open("/?debug");
  await game.getUpgrades([ROOT]);
  await game.shopButton.click();
  const mice = game.upgrade("Automatic mice");
  const details = game.page.locator("#shop-details");
  const { description, moreLevels = [] } = UPGRADES.find(({ id }) => id === "mouse")!;

  await mice.hover();
  await expect(mice).toContainText("0/3");
  await expect(details).toHaveText(`Automatic mice 0/3${description}`);
  await mice.click();
  await expect(mice).toContainText("1/3");
  await expect(details).toHaveText(`Automatic mice 1/3${moreLevels[0]!.description}`);
  await game.page.screenshot({ path: testInfo.outputPath("levels.png") });
  await mice.click();
  await mice.click();
  await expect(mice).toHaveAccessibleName(/^Automatic mice 3\/3: .*, Owned$/);
  await game.listsButton.click();
  await expect(game.page.locator(".mouse")).toHaveCount(3);
});

for (const [name, viewport] of Object.entries({
  desktop: { width: 1280, height: 800 },
  mobile: { width: 375, height: 812 },
})) {
  test.describe(name, () => {
    test.use({ viewport });

    test("the whole tree can be bought, and fits on screen", async ({ game }, testInfo) => {
      test.slow();
      await game.page.emulateMedia({ reducedMotion: "reduce" });
      await game.openPaused();

      const levels = UPGRADES.flatMap((upgrade) =>
        upgradeLevels(upgrade).map(({ cost }, index, { length }) => {
          return { title: upgrade.title, cost, done: index === length - 1 };
        })
      );
      for (const { title, cost, done } of levels) {
        await game.listsButton.click();
        while (Number((await game.points.innerText()).replace(",", "")) < cost) {
          await game.finishList();
        }
        await game.shopButton.click();
        await game.upgrade(title).click();
        if (done) await expect(game.upgrade(title)).toContainText("Owned");
        if (title === ROOT) await game.page.screenshot({ path: testInfo.outputPath("start.png") });
      }

      await expect(game.upgrades).toHaveCount(UPGRADES.length);
      for (const upgrade of await game.upgrades.all()) {
        // On a phone, the tree is wider than the screen and scrolls, in whole pixels.
        if (name === "mobile") await upgrade.scrollIntoViewIfNeeded();
        await expect(upgrade).toBeInViewport({ ratio: name === "mobile" ? 0.99 : 1 });
      }
      expect(await smallestGap(game), "space between upgrades").toBeGreaterThan(4);
      await expect(game.page.locator("#shop-details")).toBeInViewport({ ratio: 1 });
      const overflow = await game.page.evaluate(() => {
        const { scrollWidth, scrollHeight, clientWidth, clientHeight } = document.documentElement;
        return [scrollWidth - clientWidth, scrollHeight - clientHeight];
      });
      expect(overflow, "horizontal and vertical overflow").toEqual([0, 0]);
      await game.page.screenshot({ path: testInfo.outputPath("complete.png") });
    });
  });
}

for (const [name, viewport] of Object.entries({
  "short window": { width: 1330, height: 550 },
  "short and narrow window": { width: 600, height: 400 },
  "small phone": { width: 320, height: 568 },
  "phone on its side": { width: 812, height: 375 },
})) {
  test.describe(name, () => {
    test.use({ viewport });

    test("upgrades don't overlap", async ({ game }, testInfo) => {
      await game.page.emulateMedia({ reducedMotion: "reduce" });
      await game.open("/?debug");
      await game.getUpgrades(EVERY_LEVEL);
      await game.shopButton.click();
      await expect(game.upgrades).toHaveCount(UPGRADES.length);

      expect(await smallestGap(game), "space between upgrades").toBeGreaterThan(4);
      const textOverflow = await game.upgrades.evaluateAll((upgrades) =>
        Math.max(...upgrades.map(({ scrollWidth, clientWidth }) => scrollWidth - clientWidth))
      );
      expect(textOverflow, "text wider than its upgrade").toBe(0);
      const overflow = await game.page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement;
        return scrollWidth - clientWidth;
      });
      expect(overflow, "horizontal overflow").toBe(0);
      await game.page.screenshot({ path: testInfo.outputPath("shop.png"), fullPage: true });
    });
  });
}

test.describe("on a touch screen", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("holding an upgrade only shows its description, and a tap buys it", async ({ game }) => {
    await game.open("/?debug");
    await game.getUpgrades([]);
    await game.shopButton.click();
    const { title, description } = UPGRADES[0]!;
    const { x, y, width, height } = (await game.upgrade(title).boundingBox())!;
    const touch = { x: x + width / 2, y: y + height / 2 };

    const cdp = await game.page.context().newCDPSession(game.page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [touch] });
    // Real time, as the browser itself decides what a long touch is.
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await expect(game.page.locator("#shop-details")).toContainText(description);
    // Desktop browsers don't select text on a long touch, so this can only check the style.
    await expect(game.upgrade(title)).toHaveCSS("user-select", "none");
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    // Gives a purchase time to show.
    await game.page.waitForTimeout(200);
    await expect(game.upgrade(title)).toContainText("Free");

    await game.upgrade(title).tap();
    await expect(game.upgrade(title)).toContainText("Owned");
  });
});
