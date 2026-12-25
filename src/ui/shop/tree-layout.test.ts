import { expect, it } from "vitest";
import { UPGRADES } from "../../content";
import { layoutTree, smallestDistance } from "./tree-layout";

it("puts the first upgrade in the center and the rest around it without overlaps", () => {
  const positions = [...layoutTree(UPGRADES).values()];
  expect(positions).toHaveLength(UPGRADES.length);
  expect(positions[0]).toEqual({ x: 0, y: 0 });

  for (const { x, y } of positions) expect(Math.hypot(x, y)).toBeLessThanOrEqual(1.0001);
  // The tree grows to keep this distance readable, so any less makes it too big for a window.
  expect(smallestDistance(positions)).toBeGreaterThan(0.3);
});
