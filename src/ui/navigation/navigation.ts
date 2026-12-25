import { getElement } from "../dom";
import "./navigation.css";

/** Sidebar button id -> id of the view it opens. The first one is shown at the start. */
const VIEWS = {
  "show-lists": "list-slot",
  "show-shop": "shop",
  "show-quotes": "quotes",
  "show-achievements": "achievements",
  "show-stats": "stats",
  "show-options": "options",
  "show-dev-options": "dev-options",
};

export function setUpNavigation(): void {
  const entries = Object.entries(VIEWS).map(([buttonId, viewId]) => ({
    button: getElement(buttonId),
    view: getElement(viewId),
  }));

  const show = (shown: HTMLElement) => {
    for (const { button, view } of entries) {
      view.hidden = view !== shown;
      if (view === shown) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    }
  };

  for (const { button, view } of entries) button.addEventListener("click", () => show(view));
  if (entries[0]) show(entries[0].view);
}
