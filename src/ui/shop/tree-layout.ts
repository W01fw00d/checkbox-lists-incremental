import type { UpgradeContent } from "../../content";

export interface Position {
  readonly x: number;
  readonly y: number;
}

/** How far the inner ring is from the center. The outer one is at 1. */
const INNER_RADIUS = 0.58;

/** The part of the outer ring that an upgrade on the inner ring needs, even with none after it. */
const INNER_ROOM = 1.5;

/**
 * Places the tree in two rings around its center, inside a circle of radius 1. Each
 * branch gets a slice of the circle in proportion to the room it needs, so
 * branches never overlap. Longer branches go on along the outer ring, as more
 * rings would leave less space between upgrades. Uses the whole tree, hidden
 * upgrades included, so upgrades don't move as others are revealed.
 */
export function layoutTree(upgrades: readonly UpgradeContent[]): Map<string, Position> {
  const childrenOf = (id: string | null) => upgrades.filter(({ parentId }) => parentId === id);
  const allAfter = (id: string): string[] =>
    childrenOf(id).flatMap((child) => [child.id, ...allAfter(child.id)]);

  const root = childrenOf(null)[0];
  if (!root) return new Map();
  const branches = childrenOf(root.id).map(({ id }) => {
    const outer = allAfter(id);
    return { id, outer, room: Math.max(INNER_ROOM, outer.length) };
  });
  const totalRoom = branches.reduce((sum, { room }) => sum + room, 0);

  const positions = new Map([[root.id, { x: 0, y: 0 }]]);
  const place = (id: string, radius: number, angle: number) =>
    positions.set(id, { x: radius * Math.cos(angle), y: radius * Math.sin(angle) });

  let start = -0.75 * Math.PI;
  for (const { id, outer, room } of branches) {
    const size = (2 * Math.PI * room) / totalRoom;
    place(id, INNER_RADIUS, start + size / 2);
    outer.forEach((child, index) => place(child, 1, start + ((index + 0.5) * size) / outer.length));
    start += size;
  }
  return positions;
}

/** The distance between the two closest positions. */
export function smallestDistance(positions: readonly Position[]): number {
  const distances = positions.flatMap((a, index) =>
    positions.slice(index + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y))
  );
  return Math.min(2, ...distances);
}
