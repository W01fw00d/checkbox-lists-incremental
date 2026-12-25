import type { Ability } from "../content";
import type { Random } from "./deck";
import { isChecked, MOUSE_TRAP_RATE } from "./rules";
import type { ListItem, Mouse } from "./state";

/** Whether a mouse with these abilities would click the item. */
export function isMouseTarget(item: ListItem | undefined, abilities: ReadonlySet<Ability>) {
  if (!item || isChecked(item)) return false;
  if (item.trap && abilities.has("clever-mice")) return false;
  return item.typo === null || !abilities.has("careful-mice");
}

/** The index of the next item for a mouse, or null if there is nothing for it to do. */
export function pickMouseTarget(
  items: readonly ListItem[],
  mice: readonly Mouse[],
  abilities: ReadonlySet<Ability>,
  random: Random
): number | null {
  const pick = (indexes: number[]) => indexes[Math.floor(random() * indexes.length)] ?? null;

  const free = items
    .map((_, index) => index)
    .filter((index) => isMouseTarget(items[index], abilities))
    .filter((index) => !mice.some(({ target }) => target === index));
  const traps = free.filter((index) => items[index]?.trap);
  if (traps.length > 0 && random() < MOUSE_TRAP_RATE) return pick(traps);
  return pick(free.filter((index) => !items[index]?.trap));
}
