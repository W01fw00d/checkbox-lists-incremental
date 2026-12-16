import type { GameState } from "../core/state";
import { trapFocus } from "./focus-trap";
import { createListCard, type CheckHandler, type ListCard } from "./list-card";

function getElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element: #${id}`);
  return element;
}

/** Returns a function that makes the page match the state. It is cheap enough to call every frame. */
export function createView(onCheck: CheckHandler): (state: Readonly<GameState>) => void {
  const pointsEl = getElement("points");
  const slotEl = getElement("list-slot");
  trapFocus(slotEl);

  let shownPoints: number | undefined;
  let shownSerial: number | undefined;
  let card: ListCard | undefined;

  return ({ points, list }) => {
    if (points !== shownPoints) {
      pointsEl.textContent = points.toLocaleString("en");
      shownPoints = points;
    }

    if (!card || list.serial !== shownSerial) {
      // Keep keyboard players in the list, without taking focus from elsewhere.
      const hadFocus = slotEl.contains(document.activeElement);
      card = createListCard(list, onCheck);
      slotEl.replaceChildren(card.element);
      if (hadFocus) card.focus();
      shownSerial = list.serial;
    }
    card.update(list);
  };
}
