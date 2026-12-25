import type { Ability, UpgradeContent } from "../../content";
import { upgradeStatus, type GameState, type UpgradeStatus } from "../../core";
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
  "auto-mouse": { symbol: "➤", label: "one more mouse that clicks by itself" },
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
    const { symbol, label } = upgrade.ability
      ? ABILITIES[upgrade.ability]
      : { symbol: `+${upgrade.pointsPerCheck}`, label: `+${upgrade.pointsPerCheck} per checkbox` };
    gain.textContent = symbol;
    const cost = document.createElement("span");
    cost.className = "upgrade-cost";
    button.append(gain, cost);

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
      cost,
      lines,
      label,
      status: undefined as UpgradeStatus | undefined,
      free: false,
    };
  });

  function showDetails(upgrade: UpgradeContent): void {
    const title = document.createElement("strong");
    title.textContent = upgrade.title;
    const description = document.createElement("span");
    description.textContent = upgrade.description;
    detailsEl.replaceChildren(title, description);
  }

  return (state, freeUpgrades) => {
    for (const node of nodes) {
      const { upgrade, button, cost, lines, label } = node;
      const status = upgradeStatus(upgrade, state, freeUpgrades);
      if (status === node.status && freeUpgrades === node.free) continue;
      node.status = status;
      node.free = freeUpgrades;

      const price = freeUpgrades ? "Free" : `${formatNumber(upgrade.cost)} pts`;
      cost.textContent = status === "owned" ? "Owned" : price;
      button.hidden = status === "hidden";
      button.dataset.status = status;
      // Not `disabled`, so its details can still be read with the keyboard.
      button.setAttribute("aria-disabled", String(status !== "affordable"));
      button.setAttribute("aria-label", `${upgrade.title}: ${label}, ${cost.textContent}`);
      for (const line of lines) line.classList.toggle("hidden", status === "hidden");
    }
  };
}
