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
  const rows = currentItems(list).map(({ text, boxes, trap, golden }, index) => {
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
    label.classList.toggle("trap", trap);
    label.classList.toggle("golden", golden);
    const item = document.createElement("li");
    item.append(label);
    itemsEl.append(item);
    return { item, label, checkboxes, trap };
  });

  /** Moves focus from a row that is about to be hidden to the next one left, or the first. */
  const leaveRow = (index: number) => {
    const isLeft = ({ checkboxes }: (typeof rows)[number]) => checkboxes.some((c) => !c.checked);
    const next = rows.slice(index + 1).find(isLeft) ?? rows.find(isLeft);
    next?.checkboxes.find(({ checked }) => !checked)?.focus({ preventScroll: true });
  };

  element.append(title, itemsEl);

  return {
    element,
    update(list, abilities) {
      const leaving = list.exitMsLeft !== null;
      const bonus = `(+${completionBonus(list, abilities)} pts)`;
      if (reward.textContent !== bonus) reward.textContent = bonus;

      currentItems(list).forEach((item, index) => {
        const row = rows[index];
        if (!row) return;
        row.checkboxes.forEach((checkbox, box) => {
          const checked = item.boxes[box] ?? false;
          if (checkbox.checked !== checked) checkbox.checked = checked;
          // Not `disabled`, which would drop keyboard focus.
          if (checked) checkbox.setAttribute("aria-disabled", "true");
          checkbox.tabIndex = checked && abilities.has("skip-checked") ? -1 : 0;
        });
        const done = isChecked(item);
        row.label.classList.toggle("done", done);
        // Only marked once it is too late.
        row.label.classList.toggle("sprung", done && row.trap);
      });
      // Only once every row is up to date, to know which ones are left. The last item checked
      // stays, so that its tick is visible before the page goes.
      if (abilities.has("collapse-checked") && !leaving) {
        rows.forEach(({ item, label }, index) => {
          if (item.hidden || !label.classList.contains("done")) return;
          if (item.contains(document.activeElement)) leaveRow(index);
          item.hidden = true;
        });
      }
      element.classList.toggle("red-traps", abilities.has("red-traps"));
      element.classList.toggle("clickable-rows", abilities.has("clickable-rows"));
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
  };
}
