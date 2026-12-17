import { completionBonus, LIST_EXIT_MS, type ActiveList } from "../../core";
import "./list-card.css";

/** Returns whether the check was accepted. */
export type CheckHandler = (index: number) => boolean;

export interface ListCard {
  readonly element: HTMLElement;
  update(list: ActiveList): void;
  focus(): void;
}

export function createListCard(list: ActiveList, onCheck: CheckHandler): ListCard {
  const element = document.createElement("section");
  element.className = "card";
  element.style.setProperty("--exit-duration", `${LIST_EXIT_MS}ms`);

  const title = document.createElement("h1");
  title.id = "list-title";
  element.setAttribute("aria-labelledby", title.id);
  const reward = document.createElement("span");
  reward.className = "reward";
  reward.textContent = `(+${completionBonus(list)} pts)`;
  title.append(list.title, " ", reward);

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
    update({ items, exitMsLeft }) {
      checkboxes.forEach((checkbox, index) => {
        const checked = items[index]?.checked ?? false;
        if (checkbox.checked !== checked) checkbox.checked = checked;
        // Not `disabled`, which would drop keyboard focus.
        if (checked) checkbox.setAttribute("aria-disabled", "true");
      });
      element.classList.toggle("leaving", exitMsLeft !== null);
    },
    focus() {
      checkboxes[0]?.focus({ preventScroll: true });
    },
  };
}
