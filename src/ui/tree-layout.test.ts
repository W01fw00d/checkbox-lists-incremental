import { expect, it } from "vitest";
import { UPGRADES } from "../content/upgrades";
import { layoutTree } from "./tree-layout";

it("puts the first upgrade in the center and the rest around it without overlaps", () => {
  const positions = [...layoutTree(UPGRADES).values()];
  expect(positions).toHaveLength(UPGRADES.length);
  expect(positions[0]).toEqual({ x: 0, y: 0 });

  positions.forEach((a, index) => {
    expect(Math.hypot(a.x, a.y)).toBeLessThanOrEqual(1.0001);
    for (const b of positions.slice(index + 1)) {
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.45);
    }
  });
});
