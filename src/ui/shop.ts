import type { UpgradeContent } from "../content/upgrades";
import { pointsPerCheck, upgradeStatus, type UpgradeStatus } from "../core/rules";
import type { GameState } from "../core/state";
import { formatNumber, getElement } from "./dom";
import { layoutTree } from "./tree-layout";
import "./shop.css";

const SVG_NS = "http://www.w3.org/2000/svg";

const STATUS_TEXT: Record<UpgradeStatus, string> = {
  hidden: "",
  unaffordable: "Not enough points yet",
  affordable: "Click to buy",
  owned: "Owned",
};

/** Draws the upgrade tree. Returns a function that updates it to match the state. */
export function createShop(
  upgrades: readonly UpgradeContent[],
  onBuy: (id: string) => void
): (state: Readonly<GameState>) => void {
  const rateEl = getElement("shop-rate");
  const treeEl = getElement("shop-tree");
  const detailsEl = getElement("shop-details");
  const positions = layoutTree(upgrades);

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
    gain.textContent = `+${upgrade.pointsPerCheck}`;
    const cost = document.createElement("span");
    cost.className = "upgrade-cost";
    button.append(gain, cost);

    button.addEventListener("click", () => onBuy(upgrade.id));
    button.addEventListener("pointerenter", () => showDetails(upgrade));
    button.addEventListener("focus", () => showDetails(upgrade));
    treeEl.append(button);

    const parent = upgrade.parentId === null ? undefined : positions.get(upgrade.parentId);
    const line = parent && document.createElementNS(SVG_NS, "line");
    if (line) {
      line.setAttribute("x1", String(parent.x));
      line.setAttribute("y1", String(parent.y));
      line.setAttribute("x2", String(x));
      line.setAttribute("y2", String(y));
      linesEl.append(line);
    }
    return { upgrade, button, cost, line, status: undefined as UpgradeStatus | undefined };
  });

  let detailed: UpgradeContent | undefined;

  function showDetails(upgrade: UpgradeContent): void {
    detailed = upgrade;
    const title = document.createElement("strong");
    title.textContent = upgrade.title;
    const description = document.createElement("span");
    description.textContent = upgrade.description;
    const status = document.createElement("span");
    status.className = "shop-status";
    const node = nodes.find((candidate) => candidate.upgrade === upgrade);
    status.textContent = STATUS_TEXT[node?.status ?? "hidden"];
    detailsEl.replaceChildren(title, description, status);
  }

  let shownRate: number | undefined;

  return (state) => {
    const rate = pointsPerCheck(state, upgrades);
    if (rate !== shownRate) {
      rateEl.textContent = `${formatNumber(rate)} ${rate === 1 ? "point" : "points"} per checkbox`;
      shownRate = rate;
    }

    for (const node of nodes) {
      const { upgrade, button, cost, line } = node;
      const status = upgradeStatus(upgrade, state);
      if (status === node.status) continue;
      node.status = status;

      const price = `${formatNumber(upgrade.cost)} pts`;
      cost.textContent = status === "owned" ? "Owned" : price;
      button.hidden = status === "hidden";
      button.dataset.status = status;
      // Not `disabled`, so its details can still be read with the keyboard.
      button.setAttribute("aria-disabled", String(status !== "affordable"));
      button.setAttribute(
        "aria-label",
        `${upgrade.title}: +${upgrade.pointsPerCheck} per checkbox, ${cost.textContent}`
      );
      line?.classList.toggle("hidden", status === "hidden");
      if (upgrade === detailed) showDetails(upgrade);
    }
  };
}
