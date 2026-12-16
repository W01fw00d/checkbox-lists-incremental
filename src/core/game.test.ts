import { describe, expect, it } from "vitest";
import { LISTS, type ListContent } from "../content/lists";
import { Game } from "./game";
import { LIST_EXIT_MS } from "./rules";

const makeList = (id: string, size: number): ListContent => ({
  id,
  title: id,
  items: Array.from({ length: size }, (_, i) => `${id} ${i}`),
});

const completeList = (game: Game) => game.state.list.items.forEach((_, i) => game.checkItem(i));

describe("scoring", () => {
  it("gives 1 point per check", () => {
    const game = new Game([makeList("a", 5)]);
    expect(game.checkItem(3)).toBe(true);
    expect(game.state.points).toBe(1);
  });

  it.each([1, 5, 8])("gives a bonus equal to the length of a %i-item list", (size) => {
    const game = new Game([makeList("a", size)]);
    completeList(game);
    expect(game.state.points).toBe(size * 2);
  });

  it("ignores repeated checks and items that don't exist", () => {
    const game = new Game([makeList("a", 5)]);
    game.checkItem(0);
    expect(game.checkItem(0)).toBe(false);
    expect(game.checkItem(5)).toBe(false);
    expect(game.state.points).toBe(1);
  });
});

describe("list rotation", () => {
  it("replaces a list only once it is complete and its exit time has passed", () => {
    const game = new Game([makeList("a", 2), makeList("b", 2)]);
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
    const game = new Game(LISTS);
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
    const game = new Game([makeList("a", 1)]);
    const { serial } = game.state.list;
    completeList(game);
    game.tick(LIST_EXIT_MS);
    expect(game.state.list).toMatchObject({ contentId: "a", serial: serial + 1 });
  });
});

it("has unique ids and no empty lists in the content", () => {
  expect(new Set(LISTS.map(({ id }) => id)).size).toBe(LISTS.length);
  expect(LISTS.every(({ items }) => items.length > 0)).toBe(true);
});
