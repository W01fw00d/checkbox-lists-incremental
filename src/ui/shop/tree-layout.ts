import type { UpgradeContent } from "../../content";

export interface Position {
  readonly x: number;
  readonly y: number;
}

/** How far the inner ring is from the center. The outer one is at 1. */
const INNER_RADIUS = 0.6;

/** How much of the outer ring an upgrade on the inner ring takes up. On the outer one it's 1. */
const INNER_ROOM = 1.7;

interface Branch {
  readonly inner: readonly string[];
  readonly outer: readonly string[];
  readonly room: number;
}

/**
 * Places the tree in two rings around its center, inside a circle of radius 1. Each
 * branch gets a slice of the circle in proportion to the room it needs, so
 * branches never overlap. More rings would leave less space between upgrades, so
 * longer branches go on along the outer ring. Uses the whole tree, hidden
 * upgrades included, so upgrades don't move as others are revealed.
 */
export function layoutTree(upgrades: readonly UpgradeContent[]): Map<string, Position> {
  const childrenOf = (id: string | null) => upgrades.filter(({ parentId }) => parentId === id);
  const withAllAfter = (id: string): string[] => [
    id,
    ...childrenOf(id).flatMap((child) => withAllAfter(child.id)),
  ];

  const root = childrenOf(null)[0];
  if (!root) return new Map();
  const branches = childrenOf(root.id).map(({ id }) => {
    const ids = withAllAfter(id);
    return splitBranch(
      ids,
      ids.every((each) => childrenOf(each).length <= 1)
    );
  });
  const totalRoom = branches.reduce((sum, { room }) => sum + room, 0);

  const positions = new Map([[root.id, { x: 0, y: 0 }]]);
  let start = -0.75 * Math.PI;
  for (const { inner, outer, room } of branches) {
    const size = (2 * Math.PI * room) / totalRoom;
    const place = (ids: readonly string[], radius: number) =>
      ids.forEach((id, index) => {
        const angle = start + ((index + 0.5) * size) / ids.length;
        positions.set(id, { x: radius * Math.cos(angle), y: radius * Math.sin(angle) });
      });
    place(inner, INNER_RADIUS);
    place(outer, 1);
    start += size;
  }
  return positions;
}

/** Divides a branch between the rings. */
function splitBranch(ids: readonly string[], isChain: boolean): Branch {
  const split = (count: number): Branch => ({
    inner: ids.slice(0, count),
    // A chain goes along the inner ring first, and comes back along the outer one.
    outer: isChain ? ids.slice(count).reverse() : ids.slice(count),
    room: Math.max(count * INNER_ROOM, ids.length - count),
  });
  if (!isChain) return split(1);
  // The split that takes up the least room.
  return ids.map((_, index) => split(index + 1)).reduce((a, b) => (b.room < a.room ? b : a));
}

/** The distance between the two closest positions. */
export function smallestDistance(positions: readonly Position[]): number {
  const distances = positions.flatMap((a, index) =>
    positions.slice(index + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y))
  );
  return Math.min(2, ...distances);
}
