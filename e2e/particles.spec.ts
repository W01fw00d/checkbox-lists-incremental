import { LIST_EXIT_MS, MOUSE_CLICK_MS } from "../src/core";
import { expect, test, type GamePage } from "./game-page";

/** Keeps particles where they appear until finishParticles, so they can be measured. */
const holdParticles = (game: GamePage) =>
  game.page.addStyleTag({
    content: "@keyframes hold { to { opacity: 1 } } .particle { animation: hold 60s !important }",
  });

async function finishParticles(game: GamePage): Promise<void> {
  await game.particles.evaluateAll((particles) =>
    particles.forEach((particle) => particle.getAnimations().forEach((a) => a.finish()))
  );
  await expect(game.particles).toHaveCount(0);
}

test("every change in points shows its own particle", async ({ game }) => {
  await game.open();
  await holdParticles(game);

  for (const checkbox of (await game.checkboxes.all()).slice(0, -1)) {
    await checkbox.click();
    await expect(game.particles).toHaveText(["+1"]);
    await finishParticles(game);
  }
  await game.checkboxes.last().click();
  await expect(game.particles).toHaveText(["+1", "+5"]);
  const check = (await game.particles.first().boundingBox())!;
  const bonus = (await game.particles.last().boundingBox())!;
  expect(check.x + check.width, "the bonus is beside the point").toBeLessThan(bonus.x);
  expect(bonus.y).toBe(check.y);
  await finishParticles(game);

  await game.shopButton.click();
  await game.upgrade("A pen that works").click();
  await expect(game.particles).toHaveText(["-10"]);
  await finishParticles(game);

  await game.listsButton.click();
  await game.checkboxes.first().click();
  await expect(game.particles).toHaveText(["+2"]);
});

test("particles appear next to the cursor, or the focused box for the keyboard", async ({
  game,
}) => {
  await game.open();
  await holdParticles(game);

  const expectNear = async (x: number, y: number) => {
    const box = (await game.particles.boundingBox())!;
    expect(Math.abs(box.x - x), "horizontal distance").toBeLessThan(40);
    expect(Math.abs(box.y + box.height / 2 - y), "vertical distance").toBeLessThan(40);
  };

  const box = (await game.checkboxes.first().boundingBox())!;
  const cursor = { x: box.x + box.width - 4, y: box.y + 4 };
  await game.page.mouse.click(cursor.x, cursor.y);
  await expectNear(cursor.x, cursor.y);
  await finishParticles(game);

  await game.checkboxes.nth(1).focus();
  await game.page.keyboard.press("Space");
  const focused = (await game.checkboxes.nth(1).boundingBox())!;
  await expectNear(focused.x + focused.width, focused.y + focused.height / 2);
});

test("what mice earn in the background only shows in the score", async ({ game }) => {
  await game.openPaused("/?debug");
  await game.getUpgrades(["A pen that works", "Automatic mice"]);
  await game.page.clock.fastForward(60_000); // No frames in between, like a background tab.
  await expect(game.points).not.toHaveText("0");
  await expect(game.particles).toHaveCount(0);

  const points = await game.points.innerText();
  await game.passTime(MOUSE_CLICK_MS + LIST_EXIT_MS);
  await expect(game.points).not.toHaveText(points);
  await expect(game.particles, "the player is back").not.toHaveCount(0);
});

test("particles go away by themselves", async ({ game }) => {
  await game.open();
  await game.checkboxes.first().click();
  await expect(game.particles).toHaveCount(1);
  await expect(game.particles).toHaveCount(0);
});
