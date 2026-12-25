import { isPageComplete } from "./rules";
import type { ActiveList, GameState, ListItem } from "./state";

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
  Array.isArray(value.boxes) &&
  value.boxes.length > 0 &&
  value.boxes.every((box) => typeof box === "boolean");
const isPage = (value: unknown): value is ListItem[] =>
  Array.isArray(value) && value.length > 0 && value.every(isItem);

function isList(value: unknown): value is ActiveList {
  if (!isObject(value)) return false;
  const { serial, contentId, title, pages, page, exitMsLeft } = value;
  if (!isAmount(serial) || typeof contentId !== "string" || typeof title !== "string") return false;
  if (!Array.isArray(pages) || !pages.every(isPage)) return false;
  const items = pages[Number(page)];
  if (typeof page !== "number" || !items) return false;
  // Otherwise a completed page would never leave, and the player would be stuck.
  return isPageComplete(items) ? isAmount(exitMsLeft) : exitMsLeft === null;
}

/** Whether a value that was saved earlier, or edited by hand, is a state the game can resume. */
export function isGameState(value: unknown): value is GameState {
  return (
    isObject(value) &&
    isAmount(value.points) &&
    isList(value.list) &&
    isStrings(value.queue) &&
    isStrings(value.upgrades)
  );
}
