import type { ListContent } from "../content/lists";
import { dealQueue, type Random } from "./deck";
import { completionBonus, LIST_EXIT_MS, POINTS_PER_CHECK } from "./rules";
import type { ActiveList, GameState } from "./state";

/** Owns the game state. The state only changes through checkItem and tick. */
export class Game {
  readonly #state: GameState;
  readonly #content: ReadonlyMap<string, ListContent>;
  readonly #random: Random;

  constructor(content: readonly ListContent[], random: Random = Math.random) {
    if (content.length === 0) throw new Error("The game needs at least one list");
    this.#content = new Map(content.map((list) => [list.id, list]));
    this.#random = random;

    const queue: string[] = [];
    this.#state = { points: 0, queue, list: this.#dealList(queue) };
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
    this.#state.points += POINTS_PER_CHECK;

    if (list.items.every(({ checked }) => checked)) {
      this.#state.points += completionBonus(list);
      list.exitMsLeft = LIST_EXIT_MS;
    }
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
      queue.push(...dealQueue([...this.#content.keys()], previous?.contentId, this.#random));
    }
    const id = queue.shift();
    const content = id === undefined ? undefined : this.#content.get(id);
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
