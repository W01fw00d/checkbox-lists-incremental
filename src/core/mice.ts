import type { Ability } from "../content";
import type { Random } from "./deck";
import { currentItems, isChecked, MOUSE_TRAP_RATE, unsavedQuote } from "./rules";
import type { GameState, MouseTarget } from "./state";

/** Whether a mouse with these abilities would click it. */
export function isMouseTarget(
  target: MouseTarget,
  state: Readonly<GameState>,
  abilities: ReadonlySet<Ability>
): boolean {
  if (target === "quote") return abilities.has("quote-mice") && unsavedQuote(state) !== null;
  const item = currentItems(state.list)[target];
  if (!item || isChecked(item)) return false;
  if (item.trap && abilities.has("clever-mice")) return false;
  return item.typo === null || !abilities.has("careful-mice") || !state.miceLeaveTypos;
}

/** What a mouse goes for next, or null if there is nothing for it to do. */
export function pickMouseTarget(
  state: Readonly<GameState>,
  abilities: ReadonlySet<Ability>,
  random: Random
): MouseTarget | null {
  const isFree = (target: MouseTarget) =>
    isMouseTarget(target, state, abilities) && !state.mice.some((mouse) => mouse.target === target);
  if (isFree("quote")) return "quote";

  const pick = (indexes: number[]) => indexes[Math.floor(random() * indexes.length)] ?? null;
  const items = currentItems(state.list);
  const free = items.map((_, index) => index).filter(isFree);
  const traps = free.filter((index) => items[index]?.trap);
  if (traps.length > 0 && random() < MOUSE_TRAP_RATE) return pick(traps);
  const safe = free.filter((index) => !items[index]?.trap);
  return abilities.has("orderly-mice") ? (safe[0] ?? null) : pick(safe);
}
