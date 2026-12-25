import type { UpgradeContent } from "../../content";
import { ownedAbilities, type GameState } from "../../core";
import { setUpDevOptions } from "../dev-options";
import { formatNumber, getElement } from "../dom";
import { trapFocus } from "../focus-trap";
import { createListCard, type CheckHandler, type ListCard } from "../list-card";
import { setUpNavigation } from "../navigation";
import { setUpOptions } from "../options";
import { createShop } from "../shop";
import { createStats } from "../stats";
import "./view.css";

export interface ViewHandlers {
  readonly onCheck: CheckHandler;
  readonly onBuy: (upgradeId: string) => void;
  readonly onDeleteSave: () => void;
  readonly onFreeUpgradesChange: (free: boolean) => void;
}

/**
 * Returns a function that makes the page match the state. It is cheap enough to call every frame.
 * Debug mode adds a page with tools for testing by hand.
 */
export function createView(
  upgrades: readonly UpgradeContent[],
  debug: boolean,
  { onCheck, onBuy, onDeleteSave, onFreeUpgradesChange }: ViewHandlers
): (state: Readonly<GameState>, freeUpgrades: boolean) => void {
  const pointsEl = getElement("points");
  const slotEl = getElement("list-slot");
  trapFocus(getElement("game"));
  setUpNavigation();
  setUpOptions(onDeleteSave);
  if (debug) setUpDevOptions(onFreeUpgradesChange);
  const updateShop = createShop(upgrades, onBuy);
  const updateStats = createStats(upgrades);

  let shownPoints: number | undefined;
  let shownSerial: number | undefined;
  let shownPage: number | undefined;
  let card: ListCard | undefined;

  return (state, freeUpgrades) => {
    const { points, list } = state;
    if (points !== shownPoints) {
      pointsEl.textContent = formatNumber(points);
      shownPoints = points;
    }

    if (!card || list.serial !== shownSerial || list.page !== shownPage) {
      // Keep keyboard players in the list, without taking focus from elsewhere.
      const hadFocus = slotEl.contains(document.activeElement);
      card = createListCard(list, onCheck);
      slotEl.replaceChildren(card.element);
      if (hadFocus) card.focus();
      shownSerial = list.serial;
      shownPage = list.page;
    }
    card.update(list, ownedAbilities(state, upgrades));
    updateShop(state, freeUpgrades);
    updateStats(state);
  };
}
