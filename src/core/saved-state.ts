import { isPageComplete } from "./rules";
import type { ActiveList, GameState, HiddenQuote, ListItem, Mouse } from "./state";

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
const isAmount = (value: unknown): value is number => Number.isFinite(value) && Number(value) >= 0;
const isStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === "string");

const isItem = (value: unknown): value is ListItem =>
  isObject(value) &&
  typeof value.text === "string" &&
  typeof value.trap === "boolean" &&
  typeof value.golden === "boolean" &&
  (value.typo === null || typeof value.typo === "string") &&
  Array.isArray(value.boxes) &&
  value.boxes.length > 0 &&
  value.boxes.every((box) => typeof box === "boolean");
const isMouse = (value: unknown): value is Mouse =>
  isObject(value) && (value.target === null || isAmount(value.target)) && isAmount(value.movedMs);
const isQuote = (value: unknown): value is HiddenQuote =>
  isObject(value) &&
  typeof value.id === "string" &&
  isAmount(value.page) &&
  isAmount(value.position);
const isPage = (value: unknown): value is ListItem[] =>
  Array.isArray(value) && value.length > 0 && value.every(isItem);

function isList(value: unknown): value is ActiveList {
  if (!isObject(value)) return false;
  const { serial, contentId, title, pages, quote, page, exitMsLeft } = value;
  if (!isAmount(serial) || typeof contentId !== "string" || typeof title !== "string") return false;
  if (!Array.isArray(pages) || !pages.every(isPage)) return false;
  if (quote !== null && !isQuote(quote)) return false;
  const items = pages[Number(page)];
  if (typeof page !== "number" || !items) return false;
  // Otherwise a completed page would never leave, and the player would be stuck.
  return isPageComplete(items) ? isAmount(exitMsLeft) : exitMsLeft === null;
}

/** Updates data saved by older versions of the game. Leaves the rest as is. */
export function migrateSave(value: unknown): unknown {
  return addDefaults(addPages(value));
}

/** Saves from before lists had pages and items had several boxes. */
function addPages(value: unknown): unknown {
  if (!isObject(value) || !isObject(value.list) || !Array.isArray(value.list.items)) return value;
  const { items, ...list } = value.list;
  const page = (items as unknown[]).map((item) =>
    isObject(item) ? { text: item.text, boxes: [item.checked], trap: false } : item
  );
  return { ...value, list: { ...list, pages: [page], page: 0 } };
}

/** Saves from before some features existed: golden items, typos, mice, quotes and counters. */
function addDefaults(value: unknown): unknown {
  if (!isObject(value) || !isObject(value.list) || !Array.isArray(value.list.pages)) return value;
  const pages = (value.list.pages as unknown[]).map((page) =>
    Array.isArray(page)
      ? (page as unknown[]).map((item) =>
          isObject(item) ? { golden: false, typo: null, ...item } : item
        )
      : page
  );
  return {
    mice: [],
    quotes: [],
    counters: {},
    ...value,
    list: { quote: null, ...value.list, pages },
  };
}

/** Whether a value that was saved earlier, or edited by hand, is a state the game can resume. */
export function isGameState(value: unknown): value is GameState {
  return (
    isObject(value) &&
    isAmount(value.points) &&
    isList(value.list) &&
    isStrings(value.queue) &&
    isStrings(value.upgrades) &&
    Array.isArray(value.mice) &&
    value.mice.every(isMouse) &&
    isStrings(value.quotes) &&
    isObject(value.counters) &&
    Object.values(value.counters).every(isAmount)
  );
}
