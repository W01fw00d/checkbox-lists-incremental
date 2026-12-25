import type { AchievementContent, QuoteContent, UpgradeContent } from "../../content";
import { canBuyUpgrade, ownedAbilities, type GameState } from "../../core";
import { createAchievements } from "../achievements";
import { setUpDevOptions } from "../dev-options";
import { formatNumber, getElement } from "../dom";
import { trapFocus } from "../focus-trap";
import { createListCard, type ListCard, type ListHandlers } from "../list-card";
import { createMice, type Mice } from "../mice";
import { setUpNavigation } from "../navigation";
import { setUpOptions } from "../options";
import { createQuotes } from "../quotes";
import { createShop } from "../shop";
import { createStats } from "../stats";
import "./view.css";

export interface ViewHandlers extends ListHandlers {
  readonly onBuy: (upgradeId: string) => void;
  readonly onDeleteSave: () => void;
  readonly onFreeUpgradesChange: (free: boolean) => void;
}

export interface ViewContent {
  readonly upgrades: readonly UpgradeContent[];
  readonly quotes: readonly QuoteContent[];
  readonly achievements: readonly AchievementContent[];
}

export interface View {
  /** Makes the page match the state. It is cheap enough to call every frame. */
  update(state: Readonly<GameState>, freeUpgrades: boolean): void;
  announce(achievement: AchievementContent): void;
  getMousePosition: Mice["getPosition"];
}

/** Debug mode adds a page with tools for testing by hand. */
export function createView(
  { upgrades, quotes, achievements }: ViewContent,
  debug: boolean,
  handlers: ViewHandlers
): View {
  const pointsEl = getElement("points");
  const slotEl = getElement("list-slot");
  const shopNoticeEl = getElement("shop-notice");
  trapFocus(getElement("game"));
  setUpNavigation();
  setUpOptions(handlers.onDeleteSave);
  if (debug) setUpDevOptions(handlers.onFreeUpgradesChange);
  const updateShop = createShop(upgrades, achievements, handlers.onBuy);
  const updateStats = createStats(upgrades, achievements);
  const updateQuotes = createQuotes(quotes);
  const achievementsPage = createAchievements(achievements);
  const mice = createMice(slotEl);

  let shownPoints: number | undefined;
  let shownSerial: number | undefined;
  let shownPage: number | undefined;
  let card: ListCard | undefined;

  const update: View["update"] = (state, freeUpgrades) => {
    const { points, list } = state;
    if (points !== shownPoints) {
      pointsEl.textContent = formatNumber(points);
      shownPoints = points;
    }

    if (!card || list.serial !== shownSerial || list.page !== shownPage) {
      // Keep keyboard players in the list, without taking focus from elsewhere.
      const hadFocus = slotEl.contains(document.activeElement);
      const quote = list.quote?.page === list.page ? list.quote.id : undefined;
      const quoteText = quotes.find(({ id }) => id === quote)?.text;
      const previous = card;
      card = createListCard(list, quoteText, handlers);
      if (previous) previous.element.replaceWith(card.element);
      else slotEl.append(card.element);
      if (hadFocus) card.focus();
      shownSerial = list.serial;
      shownPage = list.page;
    }
    const quoteSaved = list.quote !== null && state.quotes.includes(list.quote.id);
    card.update(list, ownedAbilities(state, upgrades), quoteSaved);
    mice.update(state.mice, card.getTarget);
    updateShop(state, freeUpgrades);
    const canBuy = canBuyUpgrade(state, upgrades, freeUpgrades);
    if (shopNoticeEl.hidden === canBuy) {
      shopNoticeEl.hidden = !canBuy;
      // Emptied too, as it describes the button to screen readers even while hidden.
      shopNoticeEl.textContent = canBuy ? "An upgrade can be bought" : "";
    }
    updateStats(state);
    updateQuotes(state);
    achievementsPage.update(state);
  };

  return {
    update,
    announce: achievementsPage.announce,
    getMousePosition: mice.getPosition,
  };
}
