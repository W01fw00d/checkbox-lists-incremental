import type { UpgradeContent } from "../../content";

export interface Position {
  readonly x: number;
  readonly y: number;
}

/**
 * Places the tree in rings around its center, inside a circle of radius 1. Each
 * branch gets a slice of the circle in proportion to the room it needs, so
 * branches never overlap. Uses the whole tree, hidden upgrades included, so
 * upgrades don't move as others are revealed.
 */
export function layoutTree(upgrades: readonly UpgradeContent[]): Map<string, Position> {
  const childrenOf = (id: string | null) => upgrades.filter(({ parentId }) => parentId === id);
  const countRings = (id: string): number =>
    Math.max(0, ...childrenOf(id).map((child) => 1 + countRings(child.id)));
  const roots = childrenOf(null);
  const maxDepth = Math.max(1, ...roots.map(({ id }) => countRings(id)));

  // An upgrade on the outer ring needs a room of 1. Inner rings are smaller, so there the same
  // upgrade needs a bigger share of the circle, even without upgrades after it.
  const roomFor = (id: string, depth: number): number =>
    Math.max(
      maxDepth / depth,
      childrenOf(id).reduce((sum, child) => sum + roomFor(child.id, depth + 1), 0)
    );

  const polar: { id: string; depth: number; angle: number }[] = [];
  const place = (id: string, depth: number, start: number, size: number) => {
    polar.push({ id, depth, angle: start + size / 2 });
    const children = childrenOf(id).map((child) => ({
      id: child.id,
      room: roomFor(child.id, depth + 1),
    }));
    const total = children.reduce((sum, { room }) => sum + room, 0);
    let childStart = start;
    for (const child of children) {
      const childSize = (size * child.room) / total;
      place(child.id, depth + 1, childStart, childSize);
      childStart += childSize;
    }
  };
  // Starts here so that the first of four branches points straight up.
  for (const root of roots) place(root.id, 0, -0.75 * Math.PI, 2 * Math.PI);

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
