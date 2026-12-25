import type { Ability } from "../../content";
import { completionBonus, currentItems, isChecked, listExitMs, type ActiveList } from "../../core";
import "./list-card.css";

/** Returns whether the check was accepted. */
export type CheckHandler = (index: number, box: number) => boolean;

export interface ListCard {
  readonly element: HTMLElement;
  update(list: ActiveList, abilities: ReadonlySet<Ability>): void;
  focus(): void;
}

/** Draws the current page of a list. */
export function createListCard(list: ActiveList, onCheck: CheckHandler): ListCard {
  const element = document.createElement("section");
  element.className = "card";

  const title = document.createElement("h1");
  title.id = "list-title";
  element.setAttribute("aria-labelledby", title.id);
  const reward = document.createElement("span");
  reward.className = "reward";
  reward.textContent = `(+${completionBonus(list)} pts)`;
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
  const rows = currentItems(list).map(({ text, boxes, trap }, index) => {
    const checkboxes = boxes.map((_, box) => {
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      if (boxes.length > 1) {
        checkbox.setAttribute("aria-label", `${text} (${box + 1} of ${boxes.length})`);
      }
      checkbox.addEventListener("click", (event) => {
        if (!onCheck(index, box)) event.preventDefault();
      });
      // Stops the browser from shading a checked box while Space is held.
      checkbox.addEventListener("keydown", (event) => {
        if (event.key === " " && checkbox.checked) event.preventDefault();
      });
      return checkbox;
    });

    const textEl = document.createElement("span");
    textEl.textContent = text;
    const label = document.createElement("label");
    label.append(...checkboxes, textEl);
    if (checkboxes.length > 1) {
      // A label only clicks its first box, and shades it on hover. This clicks the next one left.
      label.htmlFor = "";
      label.addEventListener("click", ({ target }) => {
        if (target instanceof HTMLInputElement) return;
        checkboxes.find(({ checked }) => !checked)?.click();
      });
    }
    const item = document.createElement("li");
    item.append(label);
    itemsEl.append(item);
    return { label, checkboxes, trap };
  });

  element.append(title, itemsEl);

  return {
    element,
    update(list, abilities) {
      currentItems(list).forEach((item, index) => {
        const row = rows[index];
        if (!row) return;
        row.checkboxes.forEach((checkbox, box) => {
          const checked = item.boxes[box] ?? false;
          if (checkbox.checked !== checked) checkbox.checked = checked;
          // Not `disabled`, which would drop keyboard focus.
          if (checked) checkbox.setAttribute("aria-disabled", "true");
        });
        const done = isChecked(item);
        row.label.classList.toggle("done", done);
        // Only marked once it is too late.
        row.label.classList.toggle("sprung", done && row.trap);
      });
      element.classList.toggle("clickable-rows", abilities.has("clickable-rows"));
      element.classList.toggle("bigger-checkboxes", abilities.has("bigger-checkboxes"));

      const leaving = list.exitMsLeft !== null;
      // Set only at the start, so buying a faster exit doesn't make a leaving list jump.
      if (leaving && !element.classList.contains("leaving")) {
        element.style.setProperty("--exit-duration", `${listExitMs(abilities)}ms`);
      }
      element.classList.toggle("leaving", leaving);
    },
    focus() {
      rows[0]?.checkboxes[0]?.focus({ preventScroll: true });
    },
  };
}
