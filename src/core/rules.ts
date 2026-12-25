import type { Ability, UpgradeContent } from "../content";
import type { ActiveList, GameState } from "./state";

/** Points for checking an item before any upgrades. */
export const BASE_POINTS_PER_CHECK = 1;

/** How long a completed list stays before the next one replaces it. */
export const LIST_EXIT_MS = 600;
export const FAST_LIST_EXIT_MS = 250;

export function listExitMs(abilities: ReadonlySet<Ability>): number {
  return abilities.has("faster-lists") ? FAST_LIST_EXIT_MS : LIST_EXIT_MS;
}

export function completionBonus(list: ActiveList): number {
  return list.items.length;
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
  { upgrades: bought }: Readonly<GameState>,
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
