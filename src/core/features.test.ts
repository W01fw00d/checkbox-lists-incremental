import { describe, expect, it } from "vitest";
import {
  ACHIEVEMENTS,
  COUNTERS,
  LISTS,
  QUOTES,
  TRAPS,
  UPGRADES,
  type Ability,
  type UpgradeContent,
} from "../content";
import type { Random } from "./deck";
import { dealPages, dealQuote } from "./deal-pages";
import { Game } from "./game";
import { isSameText, makeTypo } from "./make-typo";
import { currentItems, LIST_EXIT_MS, MOUSE_CLICK_MS, TRAP_PENALTY } from "./rules";
import { isGameState } from "./saved-state";
import type { GameState, ListItem } from "./state";

/** Deals plain lists, and makes mice choose the last item. */
const plain: Random = () => 0.99;

const upgradesFor = (...abilities: Ability[]): UpgradeContent[] =>
  abilities.map((ability, index) => ({
    id: `${ability}-${index}`,
    title: "",
    description: "",
    cost: 0,
    parentId: null,
    pointsPerCheck: 0,
    ability,
  }));

const item = (text: string, extra: Partial<ListItem> = {}): ListItem => ({
  text,
  boxes: [false],
  trap: false,
  golden: false,
  typo: null,
  ...extra,
});

/** A game with these upgrades bought, in the middle of a list with these items. */
function playing(abilities: Ability[], items: ListItem[], random = plain, extra = {}): Game {
  const upgrades = upgradesFor(...abilities);
  const content = {
    lists: LISTS,
    upgrades,
    traps: TRAPS,
    quotes: QUOTES,
    achievements: ACHIEVEMENTS,
  };
  const fresh = new Game(content, undefined, random).state;
  const state: GameState = {
    ...fresh,
    points: 10,
    upgrades: upgrades.map(({ id }) => id),
    list: { ...fresh.list, pages: [items], page: 0 },
    ...extra,
  };
  return new Game(content, state, random);
}

describe("mice", () => {
  const boxes = (game: Game) => currentItems(game.state.list).map(({ boxes }) => boxes);

  it("each click one box every 3 seconds, for the usual points", () => {
    const game = playing(["auto-mouse"], [item("a"), item("b")]);
    const changes: [number, number | undefined][] = [];
    game.onPointsChange = (amount, mouse) => changes.push([amount, mouse]);
    game.tick(MOUSE_CLICK_MS - 1);
    expect(changes).toEqual([]);
    game.tick(1);
    expect(boxes(game)).toEqual([[false], [true]]);
    game.tick(MOUSE_CLICK_MS);
    expect(changes).toEqual([
      [1, 0],
      [1, 0],
      [2, 0],
    ]);
    expect(game.state.counters).toMatchObject({ "mouse-checks": 2, lists: 1 });
    expect(game.state.counters.checks).toBeUndefined();
  });

  it("choose different items, and another one if the player is faster", () => {
    const game = playing(["auto-mouse", "auto-mouse"], [item("a"), item("b"), item("c")]);
    game.tick(1000);
    expect(game.state.mice.map(({ target }) => target)).toEqual([2, 1]);
    game.checkItem(2);
    game.tick(1000);
    expect(game.state.mice).toEqual([
      { target: 0, movedMs: 1000 },
      { target: 1, movedMs: 2000 },
    ]);
    expect(isGameState(JSON.parse(JSON.stringify(game.state)))).toBe(true);
  });

  it("start again on the next list", () => {
    const game = playing(["auto-mouse"], [item("a")]);
    game.tick(1000);
    game.checkItem(0);
    game.tick(LIST_EXIT_MS - 1);
    expect(game.state.mice[0]?.target).toBeNull();
    game.tick(1);
    expect(game.state.mice[0]).toEqual({ target: 4, movedMs: 1 });
  });

  it("sometimes fall for a trap, until they are clever", () => {
    const items = () => [item("trap", { trap: true }), item("a"), item("b")];
    const always: Random = () => 0;
    const naive = playing(["auto-mouse"], items(), always);
    naive.tick(MOUSE_CLICK_MS);
    expect(naive.state.points).toBe(10 - TRAP_PENALTY);
    expect(naive.state.counters).toEqual({ "mouse-traps": 1 });

    const clever = playing(["auto-mouse", "clever-mice"], items(), always);
    clever.tick(MOUSE_CLICK_MS);
    expect(boxes(clever)).toEqual([[false], [true], [false]]);
  });

  it("leave typos alone only with the upgrade, and wait if there is nothing else", () => {
    const items = () => [item("hello", { typo: "hlelo" })];
    const rude = playing(["auto-mouse"], items());
    rude.tick(MOUSE_CLICK_MS);
    expect(boxes(rude)).toEqual([[true]]);

    const polite = playing(["auto-mouse", "careful-mice"], items());
    polite.tick(MOUSE_CLICK_MS * 3);
    expect(boxes(polite)).toEqual([[false]]);
    expect(polite.state.mice[0]?.target).toBeNull();

    polite.setMiceLeaveTypos(false);
    polite.tick(MOUSE_CLICK_MS);
    expect(boxes(polite)).toEqual([[true]]);
  });

  it("go for the first items with the upgrade, but still fall for traps", () => {
    const items = () => [item("trap", { trap: true }), item("a"), item("b"), item("c")];
    const orderly: Ability[] = ["auto-mouse", "auto-mouse", "orderly-mice"];
    const game = playing(orderly, items());
    game.tick(1);
    expect(game.state.mice.map(({ target }) => target)).toEqual([1, 2]);
    game.checkItem(1);
    game.tick(1);
    expect(game.state.mice.map(({ target }) => target)).toEqual([3, 2]);

    const naive = playing(orderly, items(), () => 0);
    naive.tick(1);
    expect(naive.state.mice.map(({ target }) => target)).toEqual([0, 1]);
  });

  it("save the quote first with the upgrade, and only one of them", () => {
    const start = (...abilities: Ability[]) => {
      const { list } = playing([], [item("a"), item("b")]).state;
      const quote = { id: "goose", page: 0, position: 2 };
      const mice: Ability[] = ["auto-mouse", "auto-mouse", "orderly-mice"];
      return playing([...mice, ...abilities], [], plain, { list: { ...list, quote } });
    };
    const without = start();
    without.tick(1);
    expect(without.state.mice.map(({ target }) => target)).toEqual([0, 1]);

    const game = start("quote-mice");
    game.tick(1);
    expect(game.state.mice.map(({ target }) => target)).toEqual(["quote", 0]);
    expect(isGameState(JSON.parse(JSON.stringify(game.state)))).toBe(true);
    game.tick(MOUSE_CLICK_MS);
    expect(game.state.quotes).toEqual(["goose"]);
    expect(game.state.counters).toMatchObject({ quotes: 1, "mouse-checks": 1 });
    game.tick(1);
    expect(game.state.mice.map(({ target }) => target)).toEqual([1, null]);
  });
});

describe("typos", () => {
  const typo = () => item("Boneless water", { typo: "Bonless water", boxes: [false, false] });

  it("complete the item at once when fixed, for 3 times its points", () => {
    const game = playing(["fix-typos"], [typo(), item("b")]);
    expect(game.fixTypo(0, "Bonelesss water")).toBe(false);
    expect(game.fixTypo(1, "b"), "without a typo").toBe(false);
    expect(game.state.points).toBe(10);
    expect(game.fixTypo(0, "Boneless water")).toBe(true);
    expect(game.fixTypo(0, "Boneless water")).toBe(false);
    expect(game.state.points).toBe(13);
    expect(currentItems(game.state.list)[0]).toMatchObject({ typo: null, boxes: [true, true] });
    expect(game.state.counters).toMatchObject({ typos: 1, checks: 1 });
  });

  it("can finish the list, multiply with gold, and can't be fixed after a normal check", () => {
    const golden = playing(["fix-typos"], [{ ...typo(), golden: true }]);
    golden.fixTypo(0, "Boneless water");
    expect(golden.state.points).toBe(10 + 15 + 1);
    expect(golden.state.list.exitMsLeft).toBe(LIST_EXIT_MS);

    const checked = playing(["fix-typos"], [{ ...typo(), boxes: [false] }, item("b")]);
    checked.checkItem(0);
    expect(checked.fixTypo(0, "Boneless water")).toBe(false);
    expect(checked.state.points).toBe(11);
  });

  it("misspell every text of the game in a single word", () => {
    for (const text of LISTS.flatMap(({ pages }) => pages.flat())) {
      for (let i = 0; i < 20; i++) {
        const typo = makeTypo(text, Math.random);
        if (typo === null) continue;
        expect(isSameText(typo, text), typo).toBe(false);
        const words = text.split(" ");
        const wrong = typo.split(" ").filter((word, index) => word !== words[index]);
        expect(wrong, typo).toHaveLength(1);
        expect(typo.split(" ")).toHaveLength(words.length);
      }
    }
    expect(makeTypo("One (1) for me", Math.random)).toBeNull();
  });

  it("forgive capitals, spaces and curly quotes", () => {
    expect(isSameText(" somebody’s  Left shoe\n", "Somebody's left shoe")).toBe(true);
    expect(isSameText("somebodys left shoe", "Somebody's left shoe")).toBe(false);
  });

  it("appear in 1 of 15 items, only with the upgrade", () => {
    const list = { id: "a", title: "a", pages: [Array<string>(20_000).fill("Boneless water")] };
    const share = (...abilities: Ability[]) => {
      const [items = []] = dealPages(list, 1, [], new Set(abilities), Math.random);
      return items.filter(({ typo }) => typo !== null).length / items.length;
    };
    expect(share()).toBe(0);
    expect(share("fix-typos")).toBeCloseTo(1 / 15, 1);
    expect(share("fix-typos")).toBeGreaterThan(0.055);
  });
});

describe("quotes", () => {
  const pages = [[item("a"), item("b")]];

  it("appear in 1 of 8 lists, without repeating saved ones", () => {
    const saved = QUOTES.slice(1).map(({ id }) => id);
    const dealt = Array.from({ length: 8000 }, () => dealQuote(pages, QUOTES, saved, Math.random));
    const found = dealt.filter((quote) => quote !== null);
    expect(found.length / dealt.length).toBeCloseTo(1 / 8, 1);
    expect(new Set(found.map(({ id }) => id))).toEqual(new Set([QUOTES[0]?.id]));
    expect(new Set(found.map(({ position }) => position))).toEqual(new Set([0, 1, 2]));
    const all = QUOTES.map(({ id }) => id);
    expect(dealQuote(pages, QUOTES, all, () => 0)).toBeNull();
  });

  it("are saved once, from their own page, and not needed to finish", () => {
    const game = playing([], [item("a")]);
    expect(game.saveQuote()).toBe(false);

    const list = { ...game.state.list, quote: { id: "goose", page: 0, position: 0 } };
    const withQuote = playing([], [item("a")], plain, { list });
    expect(withQuote.saveQuote()).toBe(true);
    expect(withQuote.saveQuote()).toBe(false);
    expect(withQuote.state.quotes).toEqual(["goose"]);

    const late = playing([], [], plain, {
      list: { ...list, pages: [[item("a")]] },
    });
    late.checkItem(0);
    expect(late.state.list.exitMsLeft).not.toBeNull();
    expect(late.saveQuote()).toBe(false);
  });

  it("have unique ids, and as many as their achievement asks for", () => {
    expect(new Set(QUOTES.map(({ id }) => id)).size).toBe(QUOTES.length);
    const goals = ACHIEVEMENTS.filter(({ counter }) => counter === "quotes").map((a) => a.goal);
    expect(Math.max(...goals)).toBe(QUOTES.length);
  });
});

describe("achievements", () => {
  it("are announced once, when their goal is reached", () => {
    const game = playing([], [item("a"), item("t", { trap: true }), item("b")], plain, {
      counters: { traps: 9 },
    });
    const titles: string[] = [];
    game.onAchievement = ({ title }) => titles.push(title);
    game.checkItem(0);
    game.checkItem(1);
    game.checkItem(2);
    expect(titles).toEqual(["It begins", "Trust issues (none)", "Closure"]);
  });

  it("use every counter, and have different titles", () => {
    expect(new Set(ACHIEVEMENTS.map(({ counter }) => counter))).toEqual(new Set(COUNTERS));
    expect(new Set(ACHIEVEMENTS.map(({ title }) => title)).size).toBe(15);
  });
});

it("keeps the mice busy after a long time in the background", () => {
  const content = {
    lists: LISTS,
    upgrades: UPGRADES,
    traps: TRAPS,
    quotes: QUOTES,
    achievements: ACHIEVEMENTS,
  };
  const game = new Game(content);
  game.freeUpgrades = true;
  for (const { id } of UPGRADES) if (id !== "careful-mice") game.buyUpgrade(id);
  for (let step = 0; step < 20 * 3600; step++) game.tick(50);
  expect(game.state.counters["mouse-checks"]).toBeGreaterThan(1500);
  expect(game.state.counters["mouse-traps"]).toBeUndefined();
  expect(isGameState(JSON.parse(JSON.stringify(game.state)))).toBe(true);
});
