import type { Ability } from "../../content";
import {
  completionBonus,
  currentItems,
  listExitMs,
  type ActiveList,
  type MouseTarget,
} from "../../core";
import { createRow, type Row, type RowHandlers } from "./row";
import "./list-card.css";

export interface ListHandlers extends RowHandlers {
  /** Returns whether the quote was saved. */
  readonly onSaveQuote: () => boolean;
}

export interface ListCard {
  readonly element: HTMLElement;
  update(list: ActiveList, abilities: ReadonlySet<Ability>, quoteSaved: boolean): void;
  focus(): void;
  /** What a mouse has to click: the quote, or the next box of an item, or its last one. */
  getTarget(target: MouseTarget): HTMLElement | undefined;
}

/** Draws the current page of a list. The text of its quote is given if it is on this page. */
export function createListCard(
  list: ActiveList,
  quoteText: string | undefined,
  handlers: ListHandlers
): ListCard {
  const element = document.createElement("section");
  element.className = "card";

  const title = document.createElement("h1");
  title.id = "list-title";
  element.setAttribute("aria-labelledby", title.id);
  const reward = document.createElement("span");
  reward.className = "reward";
  const titleText = document.createElement("span");
  titleText.textContent = list.title;
  if (list.pages.length > 1) {
    const pages = document.createElement("span");
    pages.className = "pages";
    pages.textContent = `(${list.page + 1}/${list.pages.length})`;
    titleText.append(" ", pages);
  }
  // The space isn't drawn, but separates the two for screen readers.
  title.append(titleText, " ", reward);

  const itemsEl = document.createElement("ul");
  const rows = currentItems(list).map((item, index) => {
    const row = createRow(item, index, handlers);
    itemsEl.append(row.item);
    return row;
  });

  let quoteRow: HTMLElement | undefined;
  let quoteButton: HTMLButtonElement | undefined;
  if (quoteText !== undefined && list.quote) {
    quoteButton = document.createElement("button");
    quoteButton.type = "button";
    quoteButton.className = "quote";
    quoteButton.textContent = quoteText;
    quoteButton.addEventListener("click", handlers.onSaveQuote);
    quoteRow = document.createElement("li");
    quoteRow.append(quoteButton);
    itemsEl.insertBefore(quoteRow, rows[list.quote.position]?.item ?? null);
  }

  /** Moves focus from a row that is about to be hidden to the next one left, or the first. */
  const leaveRow = (index: number) => {
    const isLeft = ({ checkboxes }: Row) => checkboxes.some((c) => !c.checked);
    const next = rows.slice(index + 1).find(isLeft) ?? rows.find(isLeft);
    next?.checkboxes.find(({ checked }) => !checked)?.focus({ preventScroll: true });
  };

  element.append(title, itemsEl);

  return {
    element,
    update(list, abilities, quoteSaved) {
      const leaving = list.exitMsLeft !== null;
      const collapse = abilities.has("collapse-checked") && !leaving;
      const bonus = `(+${completionBonus(list, abilities)} pts)`;
      if (reward.textContent !== bonus) reward.textContent = bonus;

      currentItems(list).forEach((item, index) => rows[index]?.update(item, abilities, leaving));
      // Only once every row is up to date, to know which ones are left. The last item checked
      // stays, so that its tick is visible before the page goes.
      if (collapse) {
        rows.forEach(({ item, row }, index) => {
          if (item.hidden || !row.classList.contains("done")) return;
          if (item.contains(document.activeElement)) leaveRow(index);
          item.hidden = true;
        });
      }
      if (quoteButton && quoteRow && quoteSaved) {
        quoteButton.classList.add("saved");
        quoteButton.setAttribute("aria-disabled", "true");
        if (collapse && !quoteRow.hidden) {
          if (quoteRow.contains(document.activeElement)) leaveRow((list.quote?.position ?? 0) - 1);
          quoteRow.hidden = true;
        }
      }
      element.classList.toggle("red-traps", abilities.has("red-traps"));
      element.classList.toggle("bigger-checkboxes", abilities.has("bigger-checkboxes"));

      // Set only at the start, so buying a faster exit doesn't make a leaving list jump.
      if (leaving && !element.classList.contains("leaving")) {
        element.style.setProperty("--exit-duration", `${listExitMs(abilities)}ms`);
      }
      element.classList.toggle("leaving", leaving);
    },
    focus() {
      rows[0]?.checkboxes[0]?.focus({ preventScroll: true });
    },
    getTarget(target) {
      if (target === "quote") return quoteButton;
      const checkboxes = rows[target]?.checkboxes ?? [];
      return checkboxes.find(({ checked }) => !checked) ?? checkboxes.at(-1);
    },
  };
}
