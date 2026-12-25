import { describe, expect, it } from "vitest";
import { LISTS, UPGRADES, type ListContent, type UpgradeContent } from "../content";
import { Game } from "./game";
import { FAST_LIST_EXIT_MS, LIST_EXIT_MS, upgradeStatus } from "./rules";
import { isGameState } from "./saved-state";

const makeList = (id: string, size: number): ListContent => ({
  id,
  title: id,
  items: Array.from({ length: size }, (_, i) => `${id} ${i}`),
});

const completeList = (game: Game) => game.state.list.items.forEach((_, i) => game.checkItem(i));

describe("scoring", () => {
  it("gives 1 point per check", () => {
    const game = new Game([makeList("a", 5)], []);
    expect(game.checkItem(3)).toBe(true);
    expect(game.state.points).toBe(1);
  });

  it.each([1, 5, 8])("gives a bonus equal to the length of a %i-item list", (size) => {
    const game = new Game([makeList("a", size)], []);
    completeList(game);
    expect(game.state.points).toBe(size * 2);
  });

  it("ignores repeated checks and items that don't exist", () => {
    const game = new Game([makeList("a", 5)], []);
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
  const game = new Game([makeList("a", 2)], [upgrade]);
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
    const game = new Game([makeList("a", 2), makeList("b", 2)], []);
    const first = game.state.list;
    game.tick(LIST_EXIT_MS * 2);
    expect(game.state.list).toBe(first);

    completeList(game);
    game.tick(LIST_EXIT_MS - 1);
    expect(game.state.list).toBe(first);
    expect(game.checkItem(0)).toBe(false);

    game.tick(1);
    expect(game.state.list.contentId).not.toBe(first.contentId);
    expect(game.state.list.items.every(({ checked }) => !checked)).toBe(true);
  });

  it("shows every list once per round and never the same one twice in a row", () => {
    const game = new Game(LISTS, []);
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
    const game = new Game([makeList("a", 1)], []);
    const { serial } = game.state.list;
    completeList(game);
    game.tick(LIST_EXIT_MS);
    expect(game.state.list).toMatchObject({ contentId: "a", serial: serial + 1 });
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
  const makeGame = () => new Game([makeList("a", 9)], [root, child]);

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
    expect(game.state).toMatchObject({ points: 2, upgrades: ["root"] });
    expect(game.buyUpgrade("child")).toBe(true);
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
  const game = new Game([makeList("a", 2)], [upgrade]);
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
  const game = new Game(LISTS, UPGRADES);
  const changes: number[] = [];
  game.onPointsChange = (amount) => changes.push(amount);
  game.freeUpgrades = true;

  expect(game.buyUpgrade("strong-coffee")).toBe(false);
  for (const { id } of UPGRADES) expect(game.buyUpgrade(id), id).toBe(true);
  expect(game.state.points).toBe(0);
  expect(changes).toEqual([]);
});

describe("saving", () => {
  const lists = [makeList("a", 2), makeList("b", 2), makeList("c", 2)];
  const saveAndLoad = (game: Game) => JSON.parse(JSON.stringify(game.state));

  it("resumes exactly where it was saved, also while a list is leaving", () => {
    const game = new Game(lists, []);
    game.checkItem(1);
    expect(isGameState(saveAndLoad(game))).toBe(true);
    game.checkItem(0);
    const saved = saveAndLoad(game);
    expect(isGameState(saved)).toBe(true);

    const resumed = new Game(lists, [], saved);
    expect(resumed.state).toEqual(game.state);
    resumed.tick(LIST_EXIT_MS);
    game.tick(LIST_EXIT_MS);
    expect(resumed.state).toEqual(game.state);
  });

  it("skips saved lists that no longer exist", () => {
    const saved = saveAndLoad(new Game(lists, []));
    const game = new Game([makeList("new", 2)], [], saved);
    completeList(game);
    game.tick(LIST_EXIT_MS);
    expect(game.state.list.contentId).toBe("new");
  });

  it("rejects data that can't be resumed", () => {
    const saved = saveAndLoad(new Game(lists, []));
    const stuck = { ...saved.list, items: [{ text: "", checked: true }] };
    for (const bad of [
      null,
      [],
      {},
      { ...saved, points: "1" },
      { ...saved, points: -1 },
      { ...saved, upgrades: [1] },
      { ...saved, queue: undefined },
      { ...saved, list: { ...saved.list, items: [] } },
      { ...saved, list: stuck },
    ]) {
      expect(isGameState(bad), JSON.stringify(bad)).toBe(false);
    }
  });

  it("starts over with a new list when reset", () => {
    const game = new Game(lists, []);
    const { serial } = game.state.list;
    completeList(game);
    game.reset();
    expect(game.state).toMatchObject({ points: 0, upgrades: [], list: { exitMsLeft: null } });
    expect(game.state.list.serial).toBeGreaterThan(serial);
    expect(game.state.list.items.some(({ checked }) => checked)).toBe(false);
  });
});

it("has one central upgrade, and every other one listed after its parent", () => {
  const ids = UPGRADES.map(({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(UPGRADES.filter(({ parentId }) => parentId === null)).toHaveLength(1);
  UPGRADES.forEach(({ parentId }, index) => {
    if (parentId !== null) expect(ids.slice(0, index)).toContain(parentId);
  });
});

it("has unique ids and no empty lists in the content", () => {
  expect(new Set(LISTS.map(({ id }) => id)).size).toBe(LISTS.length);
  expect(LISTS.every(({ items }) => items.length > 0)).toBe(true);
});
