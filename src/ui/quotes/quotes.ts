import type { QuoteContent } from "../../content";
import type { GameState } from "../../core";
import { getElement } from "../dom";
import "./quotes.css";

/** Draws the story, with gaps. Returns a function that updates it to match the state. */
export function createQuotes(
  quotes: readonly QuoteContent[]
): (state: Readonly<GameState>) => void {
  const listEl = getElement("quotes-story");
  const countEl = getElement("quotes-count");
  let shown: string | undefined;

  return ({ quotes: saved }) => {
    const key = saved.join();
    if (key === shown) return;
    shown = key;

    const items = quotes.map(({ id, text }) => {
      const item = document.createElement("li");
      const found = saved.includes(id);
      item.textContent = found ? text : "…";
      item.classList.toggle("missing", !found);
      if (!found) item.setAttribute("aria-label", "Missing quote");
      return item;
    });
    listEl.replaceChildren(...items);

    const count = quotes.filter(({ id }) => saved.includes(id)).length;
    const hint =
      count === quotes.length
        ? "That's all of them. Try to sleep."
        : "Some lists have a quote among their items. Click it to save it here.";
    countEl.textContent = `${count} of ${quotes.length} quotes. ${hint}`;
  };
}
