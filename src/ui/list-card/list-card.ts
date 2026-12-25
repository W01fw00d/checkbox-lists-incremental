import type { Ability } from "../../content";
import { completionBonus, listExitMs, type ActiveList } from "../../core";
import "./list-card.css";

/** Returns whether the check was accepted. */
export type CheckHandler = (index: number) => boolean;

export interface ListCard {
  readonly element: HTMLElement;
  update(list: ActiveList, abilities: ReadonlySet<Ability>): void;
  focus(): void;
}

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
  // The space isn't drawn, but separates the two for screen readers.
  title.append(titleText, " ", reward);

  const itemsEl = document.createElement("ul");
  const checkboxes = list.items.map(({ text }, index) => {
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.addEventListener("click", (event) => {
      if (!onCheck(index)) event.preventDefault();
    });
    // Stops the browser from shading a checked box while Space is held.
    checkbox.addEventListener("keydown", (event) => {
      if (event.key === " " && checkbox.checked) event.preventDefault();
    });

    const textEl = document.createElement("span");
    textEl.textContent = text;
    const label = document.createElement("label");
    label.append(checkbox, textEl);
    const item = document.createElement("li");
    item.append(label);
    itemsEl.append(item);
    return checkbox;
  });

  element.append(title, itemsEl);

  return {
    element,
    update({ items, exitMsLeft }, abilities) {
      checkboxes.forEach((checkbox, index) => {
        const checked = items[index]?.checked ?? false;
        if (checkbox.checked !== checked) checkbox.checked = checked;
        // Not `disabled`, which would drop keyboard focus.
        if (checked) checkbox.setAttribute("aria-disabled", "true");
      });
      element.classList.toggle("clickable-rows", abilities.has("clickable-rows"));
      element.classList.toggle("bigger-checkboxes", abilities.has("bigger-checkboxes"));

      const leaving = exitMsLeft !== null;
      // Set only at the start, so buying a faster exit doesn't make a leaving list jump.
      if (leaving && !element.classList.contains("leaving")) {
        element.style.setProperty("--exit-duration", `${listExitMs(abilities)}ms`);
      }
      element.classList.toggle("leaving", leaving);
    },
    focus() {
      checkboxes[0]?.focus({ preventScroll: true });
    },
  };
}
