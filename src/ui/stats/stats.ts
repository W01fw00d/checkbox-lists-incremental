import type { AchievementContent, UpgradeContent } from "../../content";
import { pointsPerCheck, type GameState } from "../../core";
import { formatNumber, getElement } from "../dom";
import "./stats.css";

/** Returns a function that updates the stats screen to match the state. */
export function createStats(
  upgrades: readonly UpgradeContent[],
  achievements: readonly AchievementContent[]
): (state: Readonly<GameState>) => void {
  const rateEl = getElement("stats-points-per-check");
  let shownRate: number | undefined;

  return (state) => {
    const rate = pointsPerCheck(state, upgrades, achievements);
    if (rate === shownRate) return;
    rateEl.textContent = `${formatNumber(rate)} ${rate === 1 ? "point" : "points"} per checkbox`;
    shownRate = rate;
  };
}
