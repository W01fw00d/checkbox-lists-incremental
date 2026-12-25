import type { ListContent, UpgradeContent } from "../content";
import { dealPages } from "./deal-pages";
import { dealQueue, type Random } from "./deck";
import {
  completionBonus,
  currentItems,
  GOLDEN_MULTIPLIER,
  isChecked,
  isPageComplete,
  listExitMs,
  maxPages,
  ownedAbilities,
  pointsPerCheck,
  TRAP_PENALTY,
  upgradeStatus,
} from "./rules";
import type { ActiveList, GameState } from "./state";

export interface GameContent {
  readonly lists: readonly ListContent[];
  readonly upgrades: readonly UpgradeContent[];
  readonly traps: readonly string[];
}

/** Owns the game state. The state only changes through checkItem, buyUpgrade, reset and tick. */
export class Game {
  /** Called with every separate change in points: positive when earned, negative when spent. */
  onPointsChange: (amount: number) => void = () => {};

  /** For testing by hand: upgrades cost nothing. Not part of the state, so it is never saved. */
  freeUpgrades = false;

  #state: GameState;
  readonly #lists: ReadonlyMap<string, ListContent>;
  readonly #upgrades: ReadonlyMap<string, UpgradeContent>;
  readonly #traps: readonly string[];
  readonly #random: Random;

  /** Resumes the saved game, or starts a new one without it. */
  constructor(
    { lists, upgrades, traps }: GameContent,
    saved?: GameState,
    random: Random = Math.random
  ) {
    if (lists.length === 0) throw new Error("The game needs at least one list");
    this.#lists = new Map(lists.map((list) => [list.id, list]));
    this.#upgrades = new Map(upgrades.map((upgrade) => [upgrade.id, upgrade]));
    this.#traps = traps;
    this.#random = random;

    this.#state = saved
      ? // Lists may have been removed from the content since the game was saved.
        { ...saved, queue: saved.queue.filter((id) => this.#lists.has(id)) }
      : this.#newGame();
  }

  get state(): Readonly<GameState> {
    return this.#state;
  }

  /**
   * Checks a box of an item on the current page, whoever is clicking: by default the next one
   * left. Checks are permanent, so returns false and changes nothing if the box is already
   * checked or doesn't exist, or if the page is complete.
   */
  checkItem(index: number, box?: number): boolean {
    const { list } = this.#state;
    const items = currentItems(list);
    const item = items[index];
    const boxIndex = box ?? item?.boxes.indexOf(false) ?? -1;
    if (!item || list.exitMsLeft !== null || item.boxes[boxIndex] !== false) return false;

    item.boxes[boxIndex] = true;
    if (item.trap) this.#changePoints(-Math.min(TRAP_PENALTY, this.#state.points));
    else if (isChecked(item)) {
      const points = pointsPerCheck(this.#state, this.#upgrades.values());
      this.#changePoints(points * (item.golden ? GOLDEN_MULTIPLIER : 1));
    }

    if (isPageComplete(items)) {
      const abilities = ownedAbilities(this.#state, this.#upgrades.values());
      if (list.page === list.pages.length - 1) {
        this.#changePoints(completionBonus(list, abilities));
      }
      list.exitMsLeft = listExitMs(abilities);
    }
    return true;
  }

  /** Buys an upgrade. Returns false and changes nothing if it can't be bought now. */
  buyUpgrade(id: string): boolean {
    const upgrade = this.#upgrades.get(id);
    if (!upgrade || upgradeStatus(upgrade, this.#state, this.freeUpgrades) !== "affordable") {
      return false;
    }

    if (!this.freeUpgrades) this.#changePoints(-upgrade.cost);
    this.#state.upgrades.push(id);
    return true;
  }

  /** Starts over, losing all progress. */
  reset(): void {
    this.#state = this.#newGame(this.#state.list);
  }

  /** Advances everything that happens over time. Add time-based systems here. */
  tick(dtMs: number): void {
    this.#advanceListExit(dtMs);
  }

  #newGame(previous?: ActiveList): GameState {
    const progress = { points: 0, upgrades: [], queue: [] };
    return { ...progress, list: this.#dealList(progress, previous) };
  }

  #changePoints(amount: number): void {
    if (amount === 0) return; // A trap when there is nothing to lose.
    this.#state.points += amount;
    this.onPointsChange(amount);
  }

  #advanceListExit(dtMs: number): void {
    const { list } = this.#state;
    if (list.exitMsLeft === null) return;

    list.exitMsLeft -= dtMs;
    if (list.exitMsLeft > 0) return;
    if (list.page < list.pages.length - 1) {
      list.page++;
      list.exitMsLeft = null;
    } else {
      this.#state.list = this.#dealList(this.#state, list);
    }
  }

  /** Takes the next list from the queue, refilling it once every list has been shown. */
  #dealList(progress: Omit<GameState, "list">, previous?: ActiveList): ActiveList {
    const { queue } = progress;
    if (queue.length === 0) {
      queue.push(...dealQueue([...this.#lists.keys()], previous?.contentId, this.#random));
    }
    const id = queue.shift();
    const content = id === undefined ? undefined : this.#lists.get(id);
    if (!content) throw new Error(`Unknown list: ${id}`);

    return {
      serial: (previous?.serial ?? 0) + 1,
      contentId: content.id,
      title: content.title,
      pages: dealPages(
        content,
        maxPages(progress, this.#upgrades.values()),
        this.#traps,
        ownedAbilities(progress, this.#upgrades.values()).has("golden-items"),
        this.#random
      ),
      page: 0,
      exitMsLeft: null,
    };
  }
}
