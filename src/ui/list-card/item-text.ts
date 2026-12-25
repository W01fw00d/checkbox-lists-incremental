import type { ListItem } from "../../core";

/** The text of an item as the player sees it, with its misspelt word in an element of its own. */
export function renderItemText({ text, typo }: Pick<ListItem, "text" | "typo">): Node[] {
  if (typo === null) return [new Text(text)];

  // A typo never adds or removes spaces, so the words match one by one.
  const words = text.split(" ");
  const shown = typo.split(" ");
  const index = shown.findIndex((word, i) => word !== words[i]);
  const mark = document.createElement("span");
  mark.className = "typo";
  mark.textContent = shown[index] ?? "";
  const before = shown.slice(0, index).map((word) => `${word} `);
  const after = shown.slice(index + 1).map((word) => ` ${word}`);
  return [new Text(before.join("")), mark, new Text(after.join(""))];
}
