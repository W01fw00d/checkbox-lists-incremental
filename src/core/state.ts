import type { Counter } from "../content";

export interface ListItem {
  readonly text: string;
  /** Whether each of its checkboxes is checked. Most items have only one. */
  readonly boxes: boolean[];
  /** Traps cost points when checked, and aren't needed to complete the list. */
  readonly trap: boolean;
  /** Golden items give several times the points. */
  readonly golden: boolean;
  /** The text with a typo, as the player sees it, or null without a typo to fix. */
  typo: string | null;
}

/** A piece of the story among the items of a list. It isn't needed to complete the list. */
export interface HiddenQuote {
  readonly id: string;
  /** Index of the page it is on. */
  readonly page: number;
  /** Index of the item it comes before, or the number of items if it comes last. */
  readonly position: number;
}

/** The index of an item, or the quote of the page. */
export type MouseTarget = number | "quote";

/** A mouse that clicks by itself. */
export interface Mouse {
  /** What it is moving to, or null while there is nothing for it to do. */
  target: MouseTarget | null;
  /** Time since it chose the target. */
  movedMs: number;
}

export interface ActiveList {
  /** Increases with every list dealt, so the same content shown again is still a new list. */
  readonly serial: number;
  readonly contentId: string;
  readonly title: string;
  readonly pages: readonly (readonly ListItem[])[];
  readonly quote: HiddenQuote | null;
  /** Index of the page being shown. */
  page: number;
  /** Time left before this page is replaced, or null while it still has items to check. */
  exitMsLeft: number | null;
}

/** Everything the game needs to resume. Plain data only, so it can be saved as JSON. */
export interface GameState {
  points: number;
  list: ActiveList;
  /** Content ids still to be shown before the next reshuffle. */
  queue: string[];
  /** Ids of the upgrades bought so far. */
  upgrades: string[];
  mice: Mouse[];
  /** An option of the player, for once the upgrade that lets mice leave typos is bought. */
  miceLeaveTypos: boolean;
  /** Ids of the quotes saved so far. */
  quotes: string[];
  /** Missing counters are at 0. */
  counters: Partial<Record<Counter, number>>;
}
