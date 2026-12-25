import type { Ability, UpgradeContent } from "../content";
import type { ActiveList, GameState, ListItem } from "./state";

/** Points for checking an item before any upgrades. */
export const BASE_POINTS_PER_CHECK = 1;

/** Points lost for checking a trap, as long as the player has them. */
export const TRAP_PENALTY = 2;

/** Share of the lists that have a trap. */
export const TRAP_RATE = 0.25;

/** Share of the items that have several checkboxes. */
export const MULTI_BOX_RATE = 0.1;
export const MAX_BOXES = 3;

/** Share of the items that are golden, once the upgrade for them is bought. */
export const GOLDEN_RATE = 0.05;
export const GOLDEN_MULTIPLIER = 5;

/** Points earned in total before lists can have one, two and three pages. */
const PAGE_THRESHOLDS = [0, 100, 500];

/** How long a completed page stays before the next one, or the next list, replaces it. */
export const LIST_EXIT_MS = 600;
export const FAST_LIST_EXIT_MS = 250;

export function listExitMs(abilities: ReadonlySet<Ability>): number {
  return abilities.has("faster-lists") ? FAST_LIST_EXIT_MS : LIST_EXIT_MS;
}

export function completionBonus({ pages }: ActiveList, abilities: ReadonlySet<Ability>): number {
  const extraPages = pages.length - 1;
  const multiplier = 1 + extraPages * (abilities.has("better-page-bonus") ? 2 : 1);
  return pages.flat().length * multiplier;
}

export function currentItems({ pages, page }: ActiveList): readonly ListItem[] {
  return pages[page] ?? [];
}

export function isChecked({ boxes }: ListItem): boolean {
  return boxes.every(Boolean);
}

export function isPageComplete(items: readonly ListItem[]): boolean {
  return items.every((item) => item.trap || isChecked(item));
}

/** The most pages a new list can have now. Points already spent on upgrades count too. */
export function maxPages(
  { points, upgrades: bought }: Pick<GameState, "points" | "upgrades">,
  upgrades: Iterable<UpgradeContent>
): number {
  let earned = points;
  for (const { id, cost } of upgrades) if (bought.includes(id)) earned += cost;
  return PAGE_THRESHOLDS.filter((threshold) => earned >= threshold).length;
}

export function pointsPerCheck(
  { upgrades: bought }: Readonly<GameState>,
  upgrades: Iterable<UpgradeContent>
): number {
  let points = BASE_POINTS_PER_CHECK;
  for (const upgrade of upgrades) {
    if (bought.includes(upgrade.id)) points += upgrade.pointsPerCheck;
  }
  return points;
}

/** Everything the bought upgrades allow, besides giving more points. */
export function ownedAbilities(
  { upgrades: bought }: Pick<GameState, "upgrades">,
  upgrades: Iterable<UpgradeContent>
): Set<Ability> {
  const abilities = new Set<Ability>();
  for (const { id, ability } of upgrades) {
    if (ability && bought.includes(id)) abilities.add(ability);
  }
  return abilities;
}

/** Hidden upgrades can't be seen or bought until their parent is bought. */
export type UpgradeStatus = "hidden" | "unaffordable" | "affordable" | "owned";

export function upgradeStatus(
  { id, parentId, cost }: UpgradeContent,
  { points, upgrades: bought }: Readonly<GameState>,
  freeUpgrades = false
): UpgradeStatus {
  if (bought.includes(id)) return "owned";
  if (parentId !== null && !bought.includes(parentId)) return "hidden";
  return freeUpgrades || points >= cost ? "affordable" : "unaffordable";
}
