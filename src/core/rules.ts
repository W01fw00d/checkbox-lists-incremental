import type { ActiveList } from "./state";

export const POINTS_PER_CHECK = 1;

/** How long a completed list stays before the next one replaces it. */
export const LIST_EXIT_MS = 600;

export function completionBonus(list: ActiveList): number {
  return list.items.length;
}
