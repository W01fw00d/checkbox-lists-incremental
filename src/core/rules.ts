import {
  upgradeLevels,
  type AchievementContent,
  type Ability,
  type Collection,
  type UpgradeContent,
  type UpgradeLevel,
} from "../content";
import type { ActiveList, GameState, HiddenQuote, ListItem } from "./state";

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

/** Share of the items that have a typo, once the upgrade for them is bought. */
export const TYPO_RATE = 1 / 15;
export const TYPO_MULTIPLIER = 3;

/** Share of the lists that hide a quote, until all of them are saved. */
export const QUOTE_RATE = 1 / 8;

/** How long a mouse takes for every click. */
export const MOUSE_CLICK_MS = 3000;
/** How often a mouse goes for the trap, if there is one. */
export const MOUSE_TRAP_RATE = 0.1;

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

/** The quote on the current page, or null if there is none or it is saved already. */
export function unsavedQuote({ list, quotes }: Readonly<GameState>): HiddenQuote | null {
  const { quote, page } = list;
  return quote && quote.page === page && !quotes.includes(quote.id) ? quote : null;
}

export function isPageComplete(items: readonly ListItem[]): boolean {
  return items.every((item) => item.trap || isChecked(item));
}

type Bought = Pick<GameState, "upgrades">;

/** How many levels of an upgrade are bought. */
export function boughtLevel({ id }: UpgradeContent, { upgrades }: Bought): number {
  return upgrades[id] ?? 0;
}

/** The level that can be bought next, or undefined once all of them are. */
export function nextLevel(upgrade: UpgradeContent, state: Bought): UpgradeLevel | undefined {
  return upgradeLevels(upgrade)[boughtLevel(upgrade, state)];
}

/** The most pages a new list can have now. Points already spent on upgrades count too. */
export function maxPages(
  state: Pick<GameState, "points" | "upgrades">,
  upgrades: Iterable<UpgradeContent>
): number {
  let earned = state.points;
  for (const upgrade of upgrades) {
    const bought = upgradeLevels(upgrade).slice(0, boughtLevel(upgrade, state));
    for (const { cost } of bought) earned += cost;
  }
  return PAGE_THRESHOLDS.filter((threshold) => earned >= threshold).length;
}

type Progress = Pick<GameState, "upgrades" | "quotes" | "counters">;

function countCollected(
  collection: Collection,
  { upgrades, quotes, counters }: Progress,
  achievements: readonly AchievementContent[]
): number {
  switch (collection) {
    case "upgrades":
      return Object.values(upgrades).reduce((sum, level) => sum + level, 0);
    case "quotes":
      return quotes.length;
    case "achievements":
      return achievements.filter(({ counter, goal }) => (counters[counter] ?? 0) >= goal).length;
  }
}

/** The points per check that each level of an upgrade gives now, or would give once bought. */
export function pointsPerLevel(
  { pointsPerCheck, pointFor }: UpgradeContent,
  state: Progress,
  achievements: readonly AchievementContent[]
): number {
  if (!pointFor) return pointsPerCheck;
  const count = countCollected(pointFor.of, state, achievements);
  return pointsPerCheck + Math.floor(count / pointFor.every);
}

export function pointsPerCheck(
  state: Progress,
  upgrades: Iterable<UpgradeContent>,
  achievements: readonly AchievementContent[]
): number {
  let points = BASE_POINTS_PER_CHECK;
  for (const upgrade of upgrades) {
    const level = boughtLevel(upgrade, state);
    if (level > 0) points += level * pointsPerLevel(upgrade, state, achievements);
  }
  return points;
}

/** Everything the bought upgrades allow, besides giving more points. */
export function ownedAbilities(state: Bought, upgrades: Iterable<UpgradeContent>): Set<Ability> {
  const abilities = new Set<Ability>();
  for (const upgrade of upgrades) {
    if (upgrade.ability && boughtLevel(upgrade, state) > 0) abilities.add(upgrade.ability);
  }
  return abilities;
}

/** Every level of the upgrade for mice is one more. */
export function mouseCount(state: Bought, upgrades: Iterable<UpgradeContent>): number {
  let count = 0;
  for (const upgrade of upgrades) {
    if (upgrade.ability === "auto-mouse") count += boughtLevel(upgrade, state);
  }
  return count;
}

/** Hidden upgrades can't be seen or bought until the ones they need have at least one level. */
export type UpgradeStatus = "hidden" | "unaffordable" | "affordable" | "owned";

export function upgradeStatus(
  upgrade: UpgradeContent,
  state: Readonly<GameState>,
  freeUpgrades = false
): UpgradeStatus {
  const next = nextLevel(upgrade, state);
  if (!next) return "owned";
  const needed = [upgrade.parentId, upgrade.alsoNeeds];
  if (needed.some((id) => id && !state.upgrades[id])) return "hidden";
  return freeUpgrades || state.points >= next.cost ? "affordable" : "unaffordable";
}

export function canBuyUpgrade(
  state: Readonly<GameState>,
  upgrades: readonly UpgradeContent[],
  freeUpgrades = false
): boolean {
  return upgrades.some((upgrade) => upgradeStatus(upgrade, state, freeUpgrades) === "affordable");
}
