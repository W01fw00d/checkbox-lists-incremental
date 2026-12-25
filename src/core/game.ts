import type {
  AchievementContent,
  Counter,
  ListContent,
  QuoteContent,
  UpgradeContent,
} from "../content";
import { dealPages, dealQuote } from "./deal-pages";
import { dealQueue, type Random } from "./deck";
import { isSameText } from "./make-typo";
import { isMouseTarget, pickMouseTarget } from "./mice";
import {
  completionBonus,
  currentItems,
  GOLDEN_MULTIPLIER,
  isChecked,
  isPageComplete,
  listExitMs,
  maxPages,
  MOUSE_CLICK_MS,
  mouseCount,
  ownedAbilities,
  pointsPerCheck,
  TRAP_PENALTY,
  TYPO_MULTIPLIER,
  unsavedQuote,
  upgradeStatus,
} from "./rules";
import type { ActiveList, GameState, ListItem } from "./state";

export interface GameContent {
  readonly lists: readonly ListContent[];
  readonly upgrades: readonly UpgradeContent[];
  readonly traps: readonly string[];
  readonly quotes: readonly QuoteContent[];
  readonly achievements: readonly AchievementContent[];
}

/** Owns the game state. The state only changes through the methods below. */
export class Game {
  /**
   * Called with every separate change in points: positive when earned, negative when spent. For
   * the clicks of a mouse, also with its index.
   */
  onPointsChange: (amount: number, mouse?: number) => void = () => {};

  /** Called once for every achievement, when it is unlocked. */
  onAchievement: (achievement: AchievementContent) => void = () => {};

  /** For testing by hand: upgrades cost nothing. Not part of the state, so it is never saved. */
  freeUpgrades = false;

  #state: GameState;
  readonly #lists: ReadonlyMap<string, ListContent>;
  readonly #upgrades: ReadonlyMap<string, UpgradeContent>;
  readonly #traps: readonly string[];
  readonly #quotes: readonly QuoteContent[];
  readonly #achievements: readonly AchievementContent[];
  readonly #random: Random;

  /** Resumes the saved game, or starts a new one without it. */
  constructor(
    { lists, upgrades, traps, quotes, achievements }: GameContent,
    saved?: GameState,
    random: Random = Math.random
  ) {
    if (lists.length === 0) throw new Error("The game needs at least one list");
    this.#lists = new Map(lists.map((list) => [list.id, list]));
    this.#upgrades = new Map(upgrades.map((upgrade) => [upgrade.id, upgrade]));
    this.#traps = traps;
    this.#quotes = quotes;
    this.#achievements = achievements;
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
   * Checks a box of an item on the current page: by default the next one left. Checks are
   * permanent, so returns false and changes nothing if the box is already checked or doesn't
   * exist, or if the page is complete.
   */
  checkItem(index: number, box?: number): boolean {
    return this.#check(index, box);
  }

  /**
   * Completes an item at once if the text is right, for more points. Returns false and changes
   * nothing if it isn't, or if the item has no typo to fix.
   */
  fixTypo(index: number, text: string): boolean {
    const { list } = this.#state;
    const item = currentItems(list)[index];
    if (!item || item.typo === null || isChecked(item) || list.exitMsLeft !== null) return false;
    if (!isSameText(text, item.text)) return false;

    item.typo = null;
    item.boxes.fill(true);
    this.#count("typos");
    this.#completeItem(item, TYPO_MULTIPLIER);
    this.#completePage();
    return true;
  }

  /** Saves the quote on the current page. Returns false if there is none, or it is saved already. */
  saveQuote(): boolean {
    const quote = unsavedQuote(this.#state);
    if (!quote || this.#state.list.exitMsLeft !== null) return false;
    this.#state.quotes.push(quote.id);
    this.#count("quotes");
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
    this.#count("upgrades");
    return true;
  }

  /** Whether mice leave the items with typos to the player, once the upgrade is bought. */
  setMiceLeaveTypos(leave: boolean): void {
    this.#state.miceLeaveTypos = leave;
  }

  /** Starts over, losing all progress. */
  reset(): void {
    this.#state = this.#newGame(this.#state.list);
  }

  /** Advances everything that happens over time. Add time-based systems here. */
  tick(dtMs: number): void {
    this.#advanceListExit(dtMs);
    this.#advanceMice(dtMs);
  }

  #newGame(previous?: ActiveList): GameState {
    const progress = {
      points: 0,
      upgrades: [],
      queue: [],
      mice: [],
      miceLeaveTypos: true,
      quotes: [],
      counters: {},
    };
    return { ...progress, list: this.#dealList(progress, previous) };
  }

  #check(index: number, box?: number, mouse?: number): boolean {
    const { list } = this.#state;
    const item = currentItems(list)[index];
    const boxIndex = box ?? item?.boxes.indexOf(false) ?? -1;
    if (!item || list.exitMsLeft !== null || item.boxes[boxIndex] !== false) return false;

    item.boxes[boxIndex] = true;
    if (item.trap) {
      this.#count(mouse === undefined ? "traps" : "mouse-traps");
      this.#changePoints(-Math.min(TRAP_PENALTY, this.#state.points), mouse);
    } else if (isChecked(item)) this.#completeItem(item, 1, mouse);
    this.#completePage(mouse);
    return true;
  }

  #completeItem(item: ListItem, multiplier: number, mouse?: number): void {
    this.#count(mouse === undefined ? "checks" : "mouse-checks");
    if (item.golden) this.#count("golden");
    const points = pointsPerCheck(this.#state, this.#upgrades.values());
    this.#changePoints(points * multiplier * (item.golden ? GOLDEN_MULTIPLIER : 1), mouse);
  }

  /** Gives the bonus and starts the exit of the current page, if nothing is left to check on it. */
  #completePage(mouse?: number): void {
    const { list } = this.#state;
    if (!isPageComplete(currentItems(list))) return;
    const abilities = ownedAbilities(this.#state, this.#upgrades.values());
    if (list.page === list.pages.length - 1) {
      this.#count("lists");
      this.#changePoints(completionBonus(list, abilities), mouse);
    }
    list.exitMsLeft = listExitMs(abilities);
  }

  #changePoints(amount: number, mouse?: number): void {
    if (amount === 0) return; // A trap when there is nothing to lose.
    this.#state.points += amount;
    this.onPointsChange(amount, mouse);
    if (amount > 0) this.#count("points", amount);
  }

  #count(counter: Counter, amount = 1): void {
    const before = this.#state.counters[counter] ?? 0;
    const after = before + amount;
    this.#state.counters[counter] = after;
    for (const achievement of this.#achievements) {
      const { goal } = achievement;
      if (achievement.counter === counter && before < goal && after >= goal) {
        this.onAchievement(achievement);
      }
    }
  }

  #advanceMice(dtMs: number): void {
    const { list, mice } = this.#state;
    const count = mouseCount(this.#state, this.#upgrades.values());
    while (mice.length < count) mice.push({ target: null, movedMs: 0 });
    if (mice.length === 0) return;

    const abilities = ownedAbilities(this.#state, this.#upgrades.values());
    mice.forEach((mouse, index) => {
      if (list.exitMsLeft !== null) {
        mouse.target = null;
        return;
      }
      // The player, or a new upgrade, may have left it without its target.
      if (mouse.target === null || !isMouseTarget(mouse.target, this.#state, abilities)) {
        mouse.target = null; // First, so that it can choose the same one again.
        mouse.target = pickMouseTarget(this.#state, abilities, this.#random);
        mouse.movedMs = 0;
      }
      if (mouse.target === null) return;

      mouse.movedMs += dtMs;
      if (mouse.movedMs < MOUSE_CLICK_MS) return;
      if (mouse.target === "quote") this.saveQuote();
      else this.#check(mouse.target, undefined, index);
      mouse.target = null;
    });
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

    const abilities = ownedAbilities(progress, this.#upgrades.values());
    const pages = dealPages(
      content,
      maxPages(progress, this.#upgrades.values()),
      this.#traps,
      abilities,
      this.#random
    );
    return {
      serial: (previous?.serial ?? 0) + 1,
      contentId: content.id,
      title: content.title,
      pages,
      quote: dealQuote(pages, this.#quotes, progress.quotes, this.#random),
      page: 0,
      exitMsLeft: null,
    };
  }
}
