import type { UpgradeContent } from "../../content";

export interface Position {
  readonly x: number;
  readonly y: number;
}

/** How far the inner ring is from the center. The outer one is at 1. */
const INNER_RADIUS = 0.6;

/** How much of the outer ring an upgrade on the inner ring takes up. On the outer one it's 1. */
const INNER_ROOM = 1.7;

/** Where the first branch goes: up and to the left. */
const START_ANGLE = -0.75 * Math.PI;

interface Branch {
  readonly inner: readonly string[];
  readonly outer: readonly string[];
  /** The room it takes up on each ring. */
  readonly innerRoom: number;
  readonly outerRoom: number;
}

/**
 * Places the tree in two rings around its center, inside a circle of radius 1. Branches
 * go around in order, each as close to the previous ones as both rings allow, so a short branch
 * fits beside a long one. More rings would leave less space between upgrades, so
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
  const { centers, totalRoom } = packBranches(branches);

  const positions = new Map([[root.id, { x: 0, y: 0 }]]);
  branches.forEach(({ inner, outer }, branch) => {
    const place = (ids: readonly string[], radius: number, roomEach: number) =>
      ids.forEach((id, index) => {
        const offset = (index - (ids.length - 1) / 2) * roomEach;
        const angle = START_ANGLE + (2 * Math.PI * (centers[branch]! + offset)) / totalRoom;
        positions.set(id, { x: radius * Math.cos(angle), y: radius * Math.sin(angle) });
      });
    place(inner, INNER_RADIUS, INNER_ROOM);
    place(outer, 1, 1);
  });
  return positions;
}

/** Finds the center of each branch, and how much room there has to be in the whole circle. */
function packBranches(branches: readonly Branch[]): { centers: number[]; totalRoom: number } {
  // Where the branches placed so far start and end on each ring.
  const inner = { start: Infinity, end: -Infinity };
  const outer = { start: Infinity, end: -Infinity };
  const centers = branches.map(({ innerRoom, outerRoom }, index) => {
    const center =
      index === 0
        ? 0
        : Math.max(
            inner.end + innerRoom / 2,
            outerRoom > 0 ? outer.end + outerRoom / 2 : -Infinity
          );
    inner.start = Math.min(inner.start, center - innerRoom / 2);
    inner.end = center + innerRoom / 2;
    if (outerRoom > 0) {
      outer.start = Math.min(outer.start, center - outerRoom / 2);
      outer.end = center + outerRoom / 2;
    }
    return center;
  });
  return { centers, totalRoom: Math.max(inner.end - inner.start, outer.end - outer.start) };
}

/** Divides a branch between the rings. */
function splitBranch(ids: readonly string[], isChain: boolean): Branch {
  const split = (count: number): Branch => ({
    inner: ids.slice(0, count),
    // A chain goes along the inner ring first, and comes back along the outer one.
    outer: isChain ? ids.slice(count).reverse() : ids.slice(count),
    innerRoom: count * INNER_ROOM,
    outerRoom: ids.length - count,
  });
  // The split that takes up the least room.
  const room = ({ innerRoom, outerRoom }: Branch) => Math.max(innerRoom, outerRoom);
  return ids.map((_, index) => split(index + 1)).reduce((a, b) => (room(b) < room(a) ? b : a));
}

/** The distance between the two closest positions. */
export function smallestDistance(positions: readonly Position[]): number {
  const distances = positions.flatMap((a, index) =>
    positions.slice(index + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y))
  );
  return Math.min(2, ...distances);
}
