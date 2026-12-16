import type { ListContent } from "../content/lists";
import type { UpgradeContent } from "../content/upgrades";
import { dealQueue, type Random } from "./deck";
import { completionBonus, LIST_EXIT_MS, pointsPerCheck, upgradeStatus } from "./rules";
import type { ActiveList, GameState } from "./state";

/** Owns the game state. The state only changes through checkItem, buyUpgrade and tick. */
export class Game {
  readonly #state: GameState;
  readonly #lists: ReadonlyMap<string, ListContent>;
  readonly #upgrades: ReadonlyMap<string, UpgradeContent>;
  readonly #random: Random;

  constructor(
    lists: readonly ListContent[],
    upgrades: readonly UpgradeContent[],
    random: Random = Math.random
  ) {
    if (lists.length === 0) throw new Error("The game needs at least one list");
    this.#lists = new Map(lists.map((list) => [list.id, list]));
    this.#upgrades = new Map(upgrades.map((upgrade) => [upgrade.id, upgrade]));
    this.#random = random;

    const queue: string[] = [];
    this.#state = { points: 0, upgrades: [], queue, list: this.#dealList(queue) };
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
    this.#state.points += pointsPerCheck(this.#state, this.#upgrades.values());

    if (list.items.every(({ checked }) => checked)) {
      this.#state.points += completionBonus(list);
      list.exitMsLeft = LIST_EXIT_MS;
    }
    return true;
  }

  /** Buys an upgrade. Returns false and changes nothing if it can't be bought now. */
  buyUpgrade(id: string): boolean {
    const upgrade = this.#upgrades.get(id);
    if (!upgrade || upgradeStatus(upgrade, this.#state) !== "affordable") return false;

    this.#state.points -= upgrade.cost;
    this.#state.upgrades.push(id);
    return true;
  }

  /** Advances everything that happens over time. Add time-based systems here. */
  tick(dtMs: number): void {
    this.#advanceListExit(dtMs);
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
