import type { ListContent, UpgradeContent } from "../content";
import { dealQueue, type Random } from "./deck";
import {
  completionBonus,
  listExitMs,
  ownedAbilities,
  pointsPerCheck,
  upgradeStatus,
} from "./rules";
import type { ActiveList, GameState } from "./state";

/** Owns the game state. The state only changes through checkItem, buyUpgrade, reset and tick. */
export class Game {
  /** Called with every separate change in points: positive when earned, negative when spent. */
  onPointsChange: (amount: number) => void = () => {};

  /** For testing by hand: upgrades cost nothing. Not part of the state, so it is never saved. */
  freeUpgrades = false;

  #state: GameState;
  readonly #lists: ReadonlyMap<string, ListContent>;
  readonly #upgrades: ReadonlyMap<string, UpgradeContent>;
  readonly #random: Random;

  /** Resumes the saved game, or starts a new one without it. */
  constructor(
    lists: readonly ListContent[],
    upgrades: readonly UpgradeContent[],
    saved?: GameState,
    random: Random = Math.random
  ) {
    if (lists.length === 0) throw new Error("The game needs at least one list");
    this.#lists = new Map(lists.map((list) => [list.id, list]));
    this.#upgrades = new Map(upgrades.map((upgrade) => [upgrade.id, upgrade]));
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
   * Checks an item, whoever is clicking. Checks are permanent, so returns false
   * and changes nothing if the item is already checked or doesn't exist.
   */
  checkItem(index: number): boolean {
    const { list } = this.#state;
    const item = list.items[index];
    if (!item || item.checked) return false;

    item.checked = true;
    this.#changePoints(pointsPerCheck(this.#state, this.#upgrades.values()));

    if (list.items.every(({ checked }) => checked)) {
      this.#changePoints(completionBonus(list));
      list.exitMsLeft = listExitMs(ownedAbilities(this.#state, this.#upgrades.values()));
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
    const queue: string[] = [];
    return { points: 0, upgrades: [], queue, list: this.#dealList(queue, previous) };
  }

  #changePoints(amount: number): void {
    this.#state.points += amount;
    this.onPointsChange(amount);
  }

  #advanceListExit(dtMs: number): void {
    const { list, queue } = this.#state;
    if (list.exitMsLeft === null) return;

    list.exitMsLeft -= dtMs;
    if (list.exitMsLeft <= 0) this.#state.list = this.#dealList(queue, list);
  }

  /** Takes the next list from the queue, refilling it once every list has been shown. */
  #dealList(queue: string[], previous?: ActiveList): ActiveList {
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
      items: content.items.map((text) => ({ text, checked: false })),
      exitMsLeft: null,
    };
  }
}
