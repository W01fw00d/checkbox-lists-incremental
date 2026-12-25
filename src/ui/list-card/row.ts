import type { Ability } from "../../content";
import { isChecked, type ListItem } from "../../core";
import { renderItemText } from "./item-text";

/** Each returns whether the action was accepted. */
export interface RowHandlers {
  readonly onCheck: (index: number, box: number) => boolean;
  /** Called while the player edits the text of an item. */
  readonly onEdit: (index: number, text: string) => boolean;
}

export interface Row {
  /** The list item, which can be hidden. */
  readonly item: HTMLElement;
  /** What is inside it, with the classes for its state. */
  readonly row: HTMLElement;
  readonly checkboxes: readonly HTMLInputElement[];
  update(item: ListItem, abilities: ReadonlySet<Ability>, leaving: boolean): void;
}

/** Draws an item of a list: its boxes, and its text, which can be edited to fix typos. */
export function createRow(
  { text, boxes, trap, golden }: ListItem,
  index: number,
  { onCheck, onEdit }: RowHandlers
): Row {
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
      // The last box stays, so that its tick is visible.
      if (abilities.has("collapse-boxes") && !done) {
        const next = checkboxes.find(({ checked }) => !checked);
        for (const checkbox of checkboxes) {
          if (!checkbox.checked || checkbox.hidden) continue;
          if (checkbox === document.activeElement) next?.focus({ preventScroll: true });
          checkbox.hidden = true;
        }
      }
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
