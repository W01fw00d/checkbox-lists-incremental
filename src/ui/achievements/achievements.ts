import type { AchievementContent } from "../../content";
import type { GameState } from "../../core";
import { formatNumber, getElement } from "../dom";
import "./achievements.css";

/** Draws the page of achievements, and the messages for new ones. */
export function createAchievements(achievements: readonly AchievementContent[]) {
  const listEl = getElement("achievements-list");
  const messagesEl = getElement("messages");

  const entries = achievements.map(({ title, description, counter, goal }) => {
    const item = document.createElement("li");
    const titleEl = document.createElement("strong");
    titleEl.textContent = title;
    const progress = document.createElement("span");
    progress.className = "progress";
    const descriptionEl = document.createElement("span");
    descriptionEl.className = "description";
    descriptionEl.textContent = description;
    item.append(titleEl, " ", progress, " ", descriptionEl);
    listEl.append(item);
    return { item, progress, counter, goal, shown: undefined as number | undefined };
  });

  return {
    update({ counters }: Readonly<GameState>): void {
      for (const entry of entries) {
        const count = Math.min(counters[entry.counter] ?? 0, entry.goal);
        if (count === entry.shown) continue;
        entry.shown = count;
        const done = count === entry.goal;
        entry.item.classList.toggle("unlocked", done);
        entry.progress.textContent = done
          ? "Unlocked"
          : `${formatNumber(count)} / ${formatNumber(entry.goal)}`;
      }
    },
    announce({ title }: AchievementContent): void {
      const message = document.createElement("p");
      const label = document.createElement("span");
      label.textContent = "Achievement: ";
      const titleEl = document.createElement("strong");
      titleEl.textContent = title;
      message.append(label, titleEl);
      message.addEventListener("animationend", () => message.remove());
      messagesEl.append(message);
    },
  };
}
