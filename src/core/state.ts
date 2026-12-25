export interface ListItem {
  readonly text: string;
  /** Whether each of its checkboxes is checked. Most items have only one. */
  readonly boxes: boolean[];
  /** Traps cost points when checked, and aren't needed to complete the list. */
  readonly trap: boolean;
  /** Golden items give several times the points. */
  readonly golden: boolean;
}

export interface ActiveList {
  /** Increases with every list dealt, so the same content shown again is still a new list. */
  readonly serial: number;
  readonly contentId: string;
  readonly title: string;
  readonly pages: readonly (readonly ListItem[])[];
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
}
