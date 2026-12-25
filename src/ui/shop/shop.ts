import {
  upgradeLevels,
  type AchievementContent,
  type Ability,
  type UpgradeContent,
} from "../../content";
import {
  boughtLevel,
  nextLevel,
  pointsPerLevel,
  upgradeStatus,
  type GameState,
  type UpgradeStatus,
} from "../../core";
import { formatNumber, getElement } from "../dom";
import { layoutTree, smallestDistance } from "./tree-layout";
import "./shop.css";

/** A touch this long only reads the description, so lifting the finger doesn't buy the upgrade. */
const HOLD_MS = 500;

const SVG_NS = "http://www.w3.org/2000/svg";

const ABILITIES: Record<Ability, { readonly symbol: string; readonly label: string }> = {
  "bigger-checkboxes": { symbol: "☐", label: "bigger checkboxes" },
  "faster-lists": { symbol: "»", label: "completed lists disappear faster" },
  "red-traps": { symbol: "!", label: "traps are painted red" },
  "skip-checked": { symbol: "⇥", label: "Tab skips checked items" },
  "golden-items": { symbol: "★", label: "some items are golden" },
  "better-page-bonus": { symbol: "×", label: "better bonus for lists with pages" },
  "fix-typos": { symbol: "✎", label: "texts can be edited to fix typos" },
  "red-typos": { symbol: "Aa", label: "typos are painted red" },
  "auto-mouse": { symbol: "➤", label: "one more mouse for each level" },
  "careful-mice": { symbol: "abc", label: "mice leave typos alone" },
  "clever-mice": { symbol: "IQ", label: "mice don't click on traps" },
  "orderly-mice": { symbol: "1st", label: "mice start with the first item" },
  "quote-mice": { symbol: "“”", label: "mice save quotes first" },
  "collapse-checked": { symbol: "↑", label: "checked items collapse" },
  "collapse-boxes": { symbol: "←", label: "checked boxes of an item collapse" },
};

/** Draws the upgrade tree. Returns a function that updates it to match the state. */
export function createShop(
  upgrades: readonly UpgradeContent[],
  achievements: readonly AchievementContent[],
  onBuy: (id: string) => void
): (state: Readonly<GameState>, freeUpgrades: boolean) => void {
  const treeEl = getElement("shop-tree");
  const detailsEl = getElement("shop-details");
  const positions = layoutTree(upgrades);
  treeEl.style.setProperty("--distance", String(smallestDistance([...positions.values()])));

  // On a phone the tree is wider than the screen, so it opens at the first upgrade.
  const scrollEl = getElement("shop-scroll");
  new ResizeObserver(() => {
    scrollEl.scrollLeft = (scrollEl.scrollWidth - scrollEl.clientWidth) / 2;
  }).observe(scrollEl);

  const linesEl = document.createElementNS(SVG_NS, "svg");
  linesEl.setAttribute("viewBox", "-1 -1 2 2");
  linesEl.setAttribute("aria-hidden", "true");
  treeEl.append(linesEl);

  const nodes = upgrades.map((upgrade) => {
    const { x, y } = positions.get(upgrade.id)!;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "upgrade";
    button.style.setProperty("--x", String(x));
    button.style.setProperty("--y", String(y));

    const gain = document.createElement("span");
    gain.className = "upgrade-gain";
    const cost = document.createElement("span");
    cost.className = "upgrade-cost";
    button.append(gain, cost);
    const levels = upgradeLevels(upgrade).length;
    const progress = document.createElement("span");
    if (levels > 1) {
      progress.className = "upgrade-progress";
      button.append(progress);
    }

    let touchedAt: number | undefined;
    button.addEventListener("pointerdown", ({ pointerType, timeStamp }) => {
      touchedAt = pointerType === "mouse" ? undefined : timeStamp;
    });
    button.addEventListener("click", ({ detail, timeStamp }) => {
      // Clicks from the keyboard have no detail.
      const held = detail > 0 && touchedAt !== undefined && timeStamp - touchedAt >= HOLD_MS;
      if (!held) onBuy(upgrade.id);
    });
    button.addEventListener("pointerenter", () => showDetails(upgrade));
    button.addEventListener("focus", () => showDetails(upgrade));
    treeEl.append(button);

    const lines = [upgrade.parentId, upgrade.alsoNeeds].flatMap((id) => {
      const from = id ? positions.get(id) : undefined;
      if (!from) return [];
      const line = document.createElementNS(SVG_NS, "line");
      line.setAttribute("x1", String(from.x));
      line.setAttribute("y1", String(from.y));
      line.setAttribute("x2", String(x));
      line.setAttribute("y2", String(y));
      linesEl.append(line);
      return [line];
    });
    return {
      upgrade,
      button,
      gain,
      cost,
      levels,
      progress,
      lines,
      level: undefined as number | undefined,
      points: undefined as number | undefined,
      status: undefined as UpgradeStatus | undefined,
      free: false,
    };
  });

  let detailed: UpgradeContent | undefined;
  let shownState: Readonly<GameState> | undefined;

  /** Describes the next level of an upgrade, or its last one once it has them all. */
  function showDetails(upgrade: UpgradeContent): void {
    detailed = upgrade;
    if (!shownState) return;
    const levels = upgradeLevels(upgrade);
    const title = document.createElement("strong");
    title.textContent = upgrade.title;
    if (levels.length > 1) {
      title.textContent += ` ${boughtLevel(upgrade, shownState)}/${levels.length}`;
    }
    const description = document.createElement("span");
    description.textContent = (nextLevel(upgrade, shownState) ?? levels.at(-1)!).description;
    detailsEl.replaceChildren(title, description);
  }

  return (state, freeUpgrades) => {
    shownState = state;
    for (const node of nodes) {
      const { upgrade, button, gain, cost, levels, progress, lines } = node;
      const status = upgradeStatus(upgrade, state, freeUpgrades);
      const level = boughtLevel(upgrade, state);
      const points = pointsPerLevel(upgrade, state, achievements);
      if (
        status === node.status &&
        level === node.level &&
        points === node.points &&
        freeUpgrades === node.free
      ) {
        continue;
      }
      node.level = level;
      node.points = points;
      node.status = status;
      node.free = freeUpgrades;

      const { symbol, label } = upgrade.ability
        ? ABILITIES[upgrade.ability]
        : { symbol: `+${points}`, label: `+${points} per checkbox` };
      gain.textContent = symbol;
      const next = nextLevel(upgrade, state);
      const price = freeUpgrades ? "Free" : `${formatNumber(next?.cost ?? 0)} pts`;
      cost.textContent = next ? price : "Owned";
      if (levels > 1) progress.textContent = `${level}/${levels}`;
      button.hidden = status === "hidden";
      button.dataset.status = status;
      // Not `disabled`, so its details can still be read with the keyboard.
      button.setAttribute("aria-disabled", String(status !== "affordable"));
      const name = levels > 1 ? `${upgrade.title} ${progress.textContent}` : upgrade.title;
      button.setAttribute("aria-label", `${name}: ${label}, ${cost.textContent}`);
      if (upgrade === detailed) showDetails(upgrade);
      for (const line of lines) line.classList.toggle("hidden", status === "hidden");
    }
  };
}
