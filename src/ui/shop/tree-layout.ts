import type { UpgradeContent } from "../../content";

export interface Position {
  readonly x: number;
  readonly y: number;
}

/**
 * Places the tree in rings around its center, inside a circle of radius 1. Each
 * branch gets a slice of the circle in proportion to its number of end points,
 * so branches never overlap. Uses the whole tree, hidden upgrades included, so
 * upgrades don't move as others are revealed.
 */
export function layoutTree(upgrades: readonly UpgradeContent[]): Map<string, Position> {
  const childrenOf = (id: string | null) => upgrades.filter(({ parentId }) => parentId === id);
  const countEnds = (id: string): number =>
    childrenOf(id).reduce((sum, child) => sum + countEnds(child.id), 0) || 1;

  const polar: { id: string; depth: number; angle: number }[] = [];
  const place = (id: string, depth: number, start: number, size: number) => {
    polar.push({ id, depth, angle: start + size / 2 });
    const sizePerEnd = size / countEnds(id);
    let childStart = start;
    for (const child of childrenOf(id)) {
      const childSize = sizePerEnd * countEnds(child.id);
      place(child.id, depth + 1, childStart, childSize);
      childStart += childSize;
    }
  };
  // Starts here so that the first of four branches points straight up.
  for (const root of childrenOf(null)) place(root.id, 0, -0.75 * Math.PI, 2 * Math.PI);

  const maxDepth = Math.max(1, ...polar.map(({ depth }) => depth));
  return new Map(
    polar.map(({ id, depth, angle }) => {
      const radius = depth / maxDepth;
      return [id, { x: radius * Math.cos(angle), y: radius * Math.sin(angle) }];
    })
  );
}

/** The distance between the two closest positions. */
export function smallestDistance(positions: readonly Position[]): number {
  const distances = positions.flatMap((a, index) =>
    positions.slice(index + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y))
  );
  return Math.min(2, ...distances);
}
