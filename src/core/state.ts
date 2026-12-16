export interface ListItem {
  readonly text: string;
  checked: boolean;
}

export interface ActiveList {
  /** Increases with every list dealt, so the same content shown again is still a new list. */
  readonly serial: number;
  readonly contentId: string;
  readonly title: string;
  readonly items: ListItem[];
  /** Time left before this list is replaced, or null while it still has unchecked items. */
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
