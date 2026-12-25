import type { Ability } from "../../content";
import {
  completionBonus,
  currentItems,
  isChecked,
  listExitMs,
  type ActiveList,
  type ListItem,
} from "../../core";
import { renderItemText } from "./item-text";
import "./list-card.css";

/** Each returns whether the action was accepted. */
export interface ListHandlers {
  readonly onCheck: (index: number, box: number) => boolean;
  /** Called while the player edits the text of an item. */
  readonly onEdit: (index: number, text: string) => boolean;
  readonly onSaveQuote: () => boolean;
}

export interface ListCard {
  readonly element: HTMLElement;
  update(list: ActiveList, abilities: ReadonlySet<Ability>, quoteSaved: boolean): void;
  focus(): void;
  /** The next box to check of an item, or its last one. */
  getBox(index: number): HTMLElement | undefined;
}

/** Draws the current page of a list. The text of its quote is given if it is on this page. */
export function createListCard(
  list: ActiveList,
  quoteText: string | undefined,
  { onCheck, onEdit, onSaveQuote }: ListHandlers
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
    const row = createRow(item, index, onCheck, onEdit);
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
    quoteButton.addEventListener("click", onSaveQuote);
    quoteRow = document.createElement("li");
    quoteRow.append(quoteButton);
    itemsEl.insertBefore(quoteRow, rows[list.quote.position]?.item ?? null);
  }

  /** Moves focus from a row that is about to be hidden to the next one left, or the first. */
  const leaveRow = (index: number) => {
    const isLeft = ({ checkboxes }: (typeof rows)[number]) => checkboxes.some((c) => !c.checked);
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
    getBox(index) {
      const checkboxes = rows[index]?.checkboxes ?? [];
      return checkboxes.find(({ checked }) => !checked) ?? checkboxes.at(-1);
    },
  };
}

function createRow(
  { text, boxes, trap, golden }: ListItem,
  index: number,
  onCheck: ListHandlers["onCheck"],
  onEdit: ListHandlers["onEdit"]
) {
  const textEl = document.createElement("span");
  textEl.id = `item-${index}`;
  textEl.className = "text";
  // Browsers would mark the typos, or fix them.
  textEl.spellcheck = false;
  textEl.setAttribute("autocorrect", "off");
  textEl.setAttribute("autocapitalize", "off");
  textEl.enterKeyHint = "done";
  textEl.tabIndex = -1; // Tab goes from box to box. Enter on a box edits its text.

  const checkboxes = boxes.map((_, box) => {
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    if (boxes.length > 1) {
      checkbox.setAttribute("aria-label", `${text} (${box + 1} of ${boxes.length})`);
    } else checkbox.setAttribute("aria-labelledby", textEl.id);
    checkbox.addEventListener("click", (event) => {
      if (!onCheck(index, box)) event.preventDefault();
    });
    checkbox.addEventListener("keydown", (event) => {
      // Stops the browser from shading a checked box while Space is held.
      if (event.key === " " && checkbox.checked) event.preventDefault();
      if (event.key === "Enter" && textEl.isContentEditable) {
        event.preventDefault();
        textEl.focus();
        getSelection()?.selectAllChildren(textEl);
        getSelection()?.collapseToEnd();
      }
    });
    return checkbox;
  });
  const stopEditing = () =>
    (checkboxes.find(({ checked }) => !checked) ?? checkboxes[0])?.focus({ preventScroll: true });

  textEl.addEventListener("input", () => onEdit(index, textEl.textContent ?? ""));
  textEl.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== "Escape") return;
    event.preventDefault();
    stopEditing();
  });
  // Undoes an edit that didn't fix anything.
  textEl.addEventListener("blur", () => (shownText = undefined));

  const row = document.createElement("div");
  row.className = "row";
  row.classList.toggle("trap", trap);
  row.classList.toggle("golden", golden);
  row.append(...checkboxes, textEl);
  const item = document.createElement("li");
  item.append(row);

  let shownText: string | undefined;

  return {
    item,
    row,
    checkboxes,
    update(item: ListItem, abilities: ReadonlySet<Ability>, leaving: boolean): void {
      checkboxes.forEach((checkbox, box) => {
        const checked = item.boxes[box] ?? false;
        if (checkbox.checked !== checked) checkbox.checked = checked;
        // Not `disabled`, which would drop keyboard focus.
        if (checked) checkbox.setAttribute("aria-disabled", "true");
        checkbox.tabIndex = checked && abilities.has("skip-checked") ? -1 : 0;
      });
      const done = isChecked(item);
      row.classList.toggle("done", done);
      // Only marked once it is too late.
      row.classList.toggle("sprung", done && trap);

      const editable = abilities.has("fix-typos") && !done && !leaving;
      if (!editable && document.activeElement === textEl) stopEditing();
      const mode = editable ? "plaintext-only" : "false";
      if (textEl.contentEditable !== mode) textEl.contentEditable = mode;

      const text = item.typo ?? item.text;
      if (text !== shownText && document.activeElement !== textEl) {
        textEl.replaceChildren(...renderItemText(item));
        shownText = text;
      }
      row.classList.toggle("red-typos", abilities.has("red-typos"));
    },
  };
}
