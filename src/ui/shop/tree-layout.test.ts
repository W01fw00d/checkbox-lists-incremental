import { expect, it } from "vitest";
import { UPGRADES } from "../../content";
import { layoutTree, smallestDistance } from "./tree-layout";

it("puts the first upgrade in the center and the rest around it without overlaps", () => {
  const positions = [...layoutTree(UPGRADES).values()];
  expect(positions).toHaveLength(UPGRADES.length);
  expect(positions[0]).toEqual({ x: 0, y: 0 });

  for (const { x, y } of positions) expect(Math.hypot(x, y)).toBeLessThanOrEqual(1.0001);
  // Upgrades shrink to fit this distance, so any less makes them hard to read on a phone.
  expect(smallestDistance(positions)).toBeGreaterThan(0.4);
});
