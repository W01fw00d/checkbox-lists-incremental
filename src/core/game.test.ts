import { describe, expect, it } from "vitest";
import {
  ACHIEVEMENTS,
  LISTS,
  QUOTES,
  TRAPS,
  UPGRADES,
  upgradeLevels,
  type Ability,
  type Collection,
  type ListContent,
  type UpgradeContent,
} from "../content";
import { Game } from "./game";
import { dealPages } from "./deal-pages";
import type { Random } from "./deck";
import {
  completionBonus,
  currentItems,
  FAST_LIST_EXIT_MS,
  LIST_EXIT_MS,
  pointsPerCheck,
  upgradeStatus,
} from "./rules";
import { isGameState } from "./saved-state";
import type { GameState } from "./state";

const makeList = (id: string, size: number): ListContent => ({
  id,
  title: id,
  pages: [Array.from({ length: size }, (_, i) => `${id} ${i}`)],
});

/** Deals lists with one page, no traps and one box per item. */
const plain: Random = () => 0.99;
/** Deals lists with every page they can have, a trap at the top and three boxes per item. */
const hardest: Random = () => 0;

const newGame = (
  lists: readonly ListContent[],
  upgrades: readonly UpgradeContent[],
  saved?: GameState,
  random = plain
) =>
  new Game(
    { lists, upgrades, traps: TRAPS, quotes: QUOTES, achievements: ACHIEVEMENTS },
    saved,
    random
  );

const completePage = (game: Game) =>
  currentItems(game.state.list).forEach(({ boxes, trap }, i) => {
    if (!trap) boxes.forEach(() => game.checkItem(i));
  });

const completeList = (game: Game) => {
  for (let left = game.state.list.pages.length; left > 0; left--) {
    completePage(game);
    if (left > 1) game.tick(LIST_EXIT_MS);
  }
};

describe("scoring", () => {
  it("gives 1 point per check", () => {
    const game = newGame([makeList("a", 5)], []);
    expect(game.checkItem(3)).toBe(true);
    expect(game.state.points).toBe(1);
  });

  it.each([1, 5, 8])("gives a bonus equal to the length of a %i-item list", (size) => {
    const game = newGame([makeList("a", size)], []);
    completeList(game);
    expect(game.state.points).toBe(size * 2);
  });

  it("ignores repeated checks and items that don't exist", () => {
    const game = newGame([makeList("a", 5)], []);
    game.checkItem(0);
    expect(game.checkItem(0)).toBe(false);
    expect(game.checkItem(5)).toBe(false);
    expect(game.state.points).toBe(1);
  });
});

it("reports every change in points separately", () => {
  const upgrade = {
    id: "u",
    parentId: null,
    title: "",
    description: "",
    cost: 3,
    pointsPerCheck: 1,
  };
  const game = newGame([makeList("a", 2)], [upgrade]);
  const changes: number[] = [];
  game.onPointsChange = (amount) => changes.push(amount);

  game.buyUpgrade("u");
  completeList(game);
  game.checkItem(0);
  game.buyUpgrade("u");
  expect(changes).toEqual([1, 1, 2, -3]);
});

describe("list rotation", () => {
  it("replaces a list only once it is complete and its exit time has passed", () => {
    const game = newGame([makeList("a", 2), makeList("b", 2)], []);
    const first = game.state.list;
    game.tick(LIST_EXIT_MS * 2);
    expect(game.state.list).toBe(first);

    completeList(game);
    game.tick(LIST_EXIT_MS - 1);
    expect(game.state.list).toBe(first);
    expect(game.checkItem(0)).toBe(false);

    game.tick(1);
    expect(game.state.list.contentId).not.toBe(first.contentId);
    expect(currentItems(game.state.list).every(({ boxes }) => !boxes[0])).toBe(true);
  });

  it("shows every list once per round and never the same one twice in a row", () => {
    const game = newGame(LISTS, [], undefined, Math.random);
    const seen: string[] = [];
    for (let i = 0; i < LISTS.length * 50; i++) {
      seen.push(game.state.list.contentId);
      completeList(game);
      game.tick(LIST_EXIT_MS);
    }
    for (let i = 0; i < seen.length; i += LISTS.length) {
      expect(new Set(seen.slice(i, i + LISTS.length)).size).toBe(LISTS.length);
    }
    expect(seen.some((id, i) => id === seen[i - 1])).toBe(false);
  });

  it("deals the same content as a new list when there is only one", () => {
    const game = newGame([makeList("a", 1)], []);
    const { serial } = game.state.list;
    completeList(game);
    game.tick(LIST_EXIT_MS);
    expect(game.state.list).toMatchObject({ contentId: "a", serial: serial + 1 });
  });
});

describe("pages", () => {
  const long = { ...makeList("a", 2), pages: [["1", "2"], ["3"], ["4"]] };
  const start = (points: number, random: Random) => {
    const game = newGame([long], [], undefined, random);
    game.state.list.exitMsLeft = 0;
    const saved = { ...game.state, points };
    const resumed = newGame([long], [], saved, random);
    resumed.tick(1); // Deals a new list with those points.
    return resumed;
  };

  it.each([
    [0, 1],
    [99, 1],
    [100, 2],
    [499, 2],
    [500, 3],
  ])("with %i points earned, lists have up to %i", (points, pages) => {
    expect(start(points, hardest).state.list.pages).toHaveLength(pages);
    expect(start(points, plain).state.list.pages).toHaveLength(1);
  });

  it("are shown in order, with the bonus only after the last one", () => {
    const game = start(0, plain);
    const list = {
      ...game.state.list,
      pages: long.pages.map((page) =>
        page.map((text) => ({ text, boxes: [false], trap: false, golden: false, typo: null }))
      ),
    };
    const playing = newGame([long], [], { ...game.state, points: 0, list });
    const changes: number[] = [];
    playing.onPointsChange = (amount) => changes.push(amount);

    completePage(playing);
    expect(playing.checkItem(0)).toBe(false);
    playing.tick(LIST_EXIT_MS);
    expect(playing.state.list).toMatchObject({ page: 1, serial: list.serial, exitMsLeft: null });
    completePage(playing);
    playing.tick(LIST_EXIT_MS);
    completePage(playing);
    expect(changes).toEqual([1, 1, 1, 1, 12]); // 4 items on 3 pages.
    playing.tick(LIST_EXIT_MS);
    expect(playing.state.list).toMatchObject({ page: 0, serial: list.serial + 1 });
  });
});

describe("traps and items with several boxes", () => {
  const makeHard = () => newGame([makeList("a", 4)], [], undefined, hardest);

  it("adds a trap that isn't needed to complete the list, but counts for its bonus", () => {
    const game = makeHard();
    expect(currentItems(game.state.list).map(({ trap }) => trap)).toEqual([
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(completionBonus(game.state.list, new Set())).toBe(5);
    completeList(game);
    expect(game.state.points).toBe(4 + 5);
    expect(game.checkItem(0), "the trap of a completed list").toBe(false);
  });

  it("takes 2 points for a trap, but never more than there are", () => {
    const game = makeHard();
    const changes: number[] = [];
    game.onPointsChange = (amount) => changes.push(amount);
    expect(game.checkItem(0)).toBe(true);
    expect(game.checkItem(0)).toBe(false);
    expect(changes).toEqual([]);

    const richer = newGame([makeList("a", 4)], [], { ...makeHard().state, points: 3 });
    richer.checkItem(0);
    expect(richer.state.points).toBe(1);
    const poorer = newGame([makeList("a", 4)], [], { ...makeHard().state, points: 1 });
    poorer.checkItem(0);
    expect(poorer.state.points).toBe(0);
  });

  it("only gives points for the last box of an item, in any order", () => {
    const game = makeHard();
    expect(currentItems(game.state.list)[1]?.boxes).toHaveLength(3);
    expect(game.checkItem(1, 2)).toBe(true);
    expect(game.checkItem(1, 2)).toBe(false);
    expect(game.checkItem(1, 3)).toBe(false);
    game.checkItem(1);
    expect(game.state.points).toBe(0);
    game.checkItem(1);
    expect(currentItems(game.state.list)[1]?.boxes).toEqual([true, true, true]);
    expect(game.state.points).toBe(1);
  });

  it("appear about as often as intended", () => {
    const game = newGame(LISTS, [], undefined, Math.random);
    const rounds = 4000;
    let traps = 0;
    let items = 0;
    let multiBox = 0;
    for (let i = 0; i < rounds; i++) {
      const all = game.state.list.pages.flat();
      traps += all.filter(({ trap }) => trap).length;
      items += all.filter(({ trap }) => !trap).length;
      multiBox += all.filter(({ boxes }) => boxes.length > 1).length;
      completeList(game);
      game.tick(LIST_EXIT_MS);
    }
    expect(traps / rounds).toBeCloseTo(0.25, 1);
    expect(multiBox / items).toBeCloseTo(0.1, 1);
  });
});

describe("upgrades", () => {
  const makeUpgrade = (id: string, parentId: string | null): UpgradeContent => ({
    id,
    parentId,
    title: id,
    description: id,
    cost: 2,
    pointsPerCheck: 3,
  });
  const root = makeUpgrade("root", null);
  const child = makeUpgrade("child", "root");
  const makeGame = () => newGame([makeList("a", 9)], [root, child]);

  it("costs points and increases the points of later checks", () => {
    const game = makeGame();
    game.checkItem(0);
    expect(game.buyUpgrade("root")).toBe(false);
    game.checkItem(1);
    expect(game.buyUpgrade("root")).toBe(true);
    expect(game.state.points).toBe(0);
    game.checkItem(2);
    expect(game.state.points).toBe(4);
  });

  it("can't be bought twice, before its parent, or if it doesn't exist", () => {
    const game = makeGame();
    for (let i = 0; i < 4; i++) game.checkItem(i);
    expect(game.buyUpgrade("child")).toBe(false);
    expect(game.buyUpgrade("missing")).toBe(false);
    expect(game.state.points).toBe(4);

    game.buyUpgrade("root");
    expect(game.buyUpgrade("root")).toBe(false);
    expect(game.state).toMatchObject({ points: 2, upgrades: { root: 1 } });
    expect(game.buyUpgrade("child")).toBe(true);
  });

  it("can have several levels, each with its own cost, and the first one reveals others", () => {
    const levels = [
      { description: "", cost: 3 },
      { description: "", cost: 4 },
    ];
    const game = newGame([makeList("a", 30)], [{ ...root, moreLevels: levels }, child]);
    for (let i = 0; i < 2; i++) game.checkItem(i);
    expect(game.buyUpgrade("root")).toBe(true);
    expect(upgradeStatus(child, game.state)).toBe("unaffordable");
    expect(game.buyUpgrade("root"), "the second level costs more").toBe(false);
    game.checkItem(2);
    expect(game.buyUpgrade("root")).toBe(true);
    expect(game.state).toMatchObject({ points: 1, upgrades: { root: 2 } });
    game.checkItem(3);
    expect(game.state.points).toBe(1 + 7);
    expect(game.buyUpgrade("root")).toBe(true);
    expect(game.buyUpgrade("root"), "there are only three").toBe(false);
    expect(game.state).toMatchObject({ points: 4, upgrades: { root: 3 } });
  });

  it("can give more points for the upgrades, quotes and achievements the player has", () => {
    const { counters: _, ...rest } = newGame([makeList("a", 1)], []).state;
    const state = {
      ...rest,
      quotes: ["a", "b", "c"],
      counters: { checks: 100, lists: 1 }, // Three achievements.
      upgrades: { root: 3, bonus: 1 },
    };
    const points = (of: Collection, every: number, bought = state) =>
      pointsPerCheck(
        bought,
        [{ ...makeUpgrade("bonus", null), pointsPerCheck: 0, pointFor: { every, of } }],
        ACHIEVEMENTS
      );
    expect(points("upgrades", 2)).toBe(1 + 2);
    expect(points("upgrades", 5)).toBe(1);
    expect(points("quotes", 2)).toBe(1 + 1);
    expect(points("achievements", 1)).toBe(1 + 3);
    expect(points("quotes", 1, { ...state, upgrades: { root: 3, bonus: 0 } })).toBe(1);
  });

  it("is hidden until its parent is bought", () => {
    const game = makeGame();
    expect(upgradeStatus(root, game.state)).toBe("unaffordable");
    expect(upgradeStatus(child, game.state)).toBe("hidden");
    game.checkItem(0);
    game.checkItem(1);
    expect(upgradeStatus(root, game.state)).toBe("affordable");
    game.buyUpgrade("root");
    expect(upgradeStatus(root, game.state)).toBe("owned");
    expect(upgradeStatus(child, game.state)).toBe("unaffordable");
  });
});

describe("golden items", () => {
  const upgrade: UpgradeContent = {
    id: "u",
    parentId: null,
    title: "",
    description: "",
    cost: 1,
    pointsPerCheck: 2,
    ability: "golden-items",
  };

  it("give 5 times the points, once the upgrade is bought and a new list is dealt", () => {
    const game = newGame([makeList("a", 1)], [upgrade], undefined, hardest);
    expect(currentItems(game.state.list).some(({ golden }) => golden)).toBe(false);
    completeList(game);
    game.buyUpgrade("u");
    game.tick(LIST_EXIT_MS);
    const [trap, item] = currentItems(game.state.list);
    expect(trap).toMatchObject({ trap: true, golden: false, typo: null });
    expect(item).toMatchObject({ trap: false, golden: true });

    const changes: number[] = [];
    game.onPointsChange = (amount) => changes.push(amount);
    item?.boxes.forEach(() => game.checkItem(1));
    expect(changes).toEqual([15, 2]); // 3 points x 5, and the bonus as usual.
  });

  it("appear about 1 in 20 times", () => {
    const [items = []] = dealPages(
      makeList("a", 20_000),
      1,
      [],
      new Set(["golden-items"]),
      Math.random
    );
    const share = items.filter(({ golden }) => golden).length / items.length;
    expect(share).toBeGreaterThan(0.04);
    expect(share).toBeLessThan(0.06);
  });
});

it("counts every page after the first double once the upgrade for it is bought", () => {
  const list = newGame([makeList("a", 2)], []).state.list;
  const [page = []] = list.pages;
  const bonuses = (abilities: Set<Ability>) =>
    [1, 2, 3].map((count) =>
      completionBonus({ ...list, pages: Array(count).fill(page) }, abilities)
    );
  expect(bonuses(new Set())).toEqual([2, 4 * 2, 6 * 3]);
  expect(bonuses(new Set(["better-page-bonus"]))).toEqual([2, 4 * 3, 6 * 5]);
});

it("replaces completed lists sooner once the upgrade for it is bought", () => {
  const upgrade: UpgradeContent = {
    id: "u",
    parentId: null,
    title: "",
    description: "",
    cost: 1,
    pointsPerCheck: 0,
    ability: "faster-lists",
  };
  const game = newGame([makeList("a", 2)], [upgrade]);
  const first = game.state.list;
  game.checkItem(0);
  game.buyUpgrade("u");
  game.checkItem(1);
  game.tick(FAST_LIST_EXIT_MS - 1);
  expect(game.state.list).toBe(first);
  game.tick(1);
  expect(game.state.list).not.toBe(first);
});

it("gives upgrades for free in that mode, but still in order", () => {
  const game = newGame(LISTS, UPGRADES);
  const changes: number[] = [];
  game.onPointsChange = (amount) => changes.push(amount);
  game.freeUpgrades = true;

  expect(game.buyUpgrade("office-comforts")).toBe(false);
  for (const upgrade of UPGRADES) {
    for (const _ of upgradeLevels(upgrade)) expect(game.buyUpgrade(upgrade.id)).toBe(true);
    expect(game.buyUpgrade(upgrade.id), upgrade.id).toBe(false);
  }
  expect(game.state.points).toBe(0);
  expect(changes).toEqual([]);
});

describe("saving", () => {
  const lists = [makeList("a", 2), makeList("b", 2), makeList("c", 2)];
  const saveAndLoad = (game: Game) => JSON.parse(JSON.stringify(game.state));

  it("resumes exactly where it was saved, also while a list is leaving", () => {
    const game = newGame(lists, []);
    game.checkItem(1);
    expect(isGameState(saveAndLoad(game))).toBe(true);
    game.checkItem(0);
    const saved = saveAndLoad(game);
    expect(isGameState(saved)).toBe(true);

    const resumed = newGame(lists, [], saved);
    expect(resumed.state).toEqual(game.state);
    resumed.tick(LIST_EXIT_MS);
    game.tick(LIST_EXIT_MS);
    expect(resumed.state).toEqual(game.state);
  });

  it("skips saved lists that no longer exist", () => {
    const saved = saveAndLoad(newGame(lists, []));
    const game = newGame([makeList("new", 2)], [], saved);
    completeList(game);
    game.tick(LIST_EXIT_MS);
    expect(game.state.list.contentId).toBe("new");
  });

  it("rejects data that can't be resumed", () => {
    const saved = saveAndLoad(newGame(lists, []));
    const stuck = {
      ...saved.list,
      pages: [[{ text: "", boxes: [true], trap: false, golden: false, typo: null }]],
    };
    for (const bad of [
      null,
      [],
      {},
      { ...saved, points: "1" },
      { ...saved, points: -1 },
      { ...saved, upgrades: ["mouse"] },
      { ...saved, upgrades: { mouse: "1" } },
      { ...saved, queue: undefined },
      { ...saved, list: { ...saved.list, pages: [] } },
      { ...saved, list: { ...saved.list, pages: [[]] } },
      { ...saved, list: { ...saved.list, page: 1 } },
      { ...saved, list: stuck },
      { ...saved, mice: [{ target: "0", movedMs: 0 }] },
      { ...saved, quotes: undefined },
      { ...saved, counters: { checks: "1" } },
      { ...saved, list: { ...saved.list, quote: {} } },
    ]) {
      expect(isGameState(bad), JSON.stringify(bad)).toBe(false);
    }
  });

  it("starts over with a new list when reset", () => {
    const game = newGame(lists, []);
    const { serial } = game.state.list;
    completeList(game);
    game.reset();
    expect(game.state).toMatchObject({ points: 0, upgrades: {}, list: { exitMsLeft: null } });
    expect(game.state.list.serial).toBeGreaterThan(serial);
    expect(currentItems(game.state.list).some(({ boxes }) => boxes[0])).toBe(false);
  });
});

it("has one central upgrade, and every other one listed after the ones it needs", () => {
  const ids = UPGRADES.map(({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(UPGRADES.filter(({ parentId }) => parentId === null)).toHaveLength(1);
  UPGRADES.forEach(({ parentId, alsoNeeds }, index) => {
    if (parentId !== null) expect(ids.slice(0, index)).toContain(parentId);
    if (alsoNeeds !== undefined) expect(ids.slice(0, index)).toContain(alsoNeeds);
  });
});

it.each([
  ["careful-mice", "mouse", "fix-typos"],
  ["clever-mice", "mouse", "red-traps"],
])("reveals %s only once both %s and %s are bought", (id, first, second) => {
  const { state } = newGame(LISTS, []);
  const upgrade = UPGRADES.find((each) => each.id === id)!;
  const status = (...upgrades: string[]) =>
    upgradeStatus(upgrade, {
      ...state,
      upgrades: Object.fromEntries(upgrades.map((id) => [id, 1])),
    });
  expect(status(first)).toBe("hidden");
  expect(status(second)).toBe("hidden");
  expect(status(first, second)).toBe("unaffordable");
});

it("has 10 different traps", () => {
  expect(new Set(TRAPS).size).toBe(10);
});

it("has unique ids and no empty lists in the content", () => {
  expect(new Set(LISTS.map(({ id }) => id)).size).toBe(LISTS.length);
  expect(
    LISTS.every(({ pages }) => pages.length > 0 && pages.every((page) => page.length > 0))
  ).toBe(true);
});
