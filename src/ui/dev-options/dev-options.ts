import { getElement } from "../dom";
import "./dev-options.css";

/** Reveals the page for testing by hand. Without this call, players can't reach it. */
export function setUpDevOptions(onFreeUpgradesChange: (free: boolean) => void): void {
  getElement("show-dev-options").hidden = false;
  const freeUpgrades = getElement("free-upgrades") as HTMLInputElement;
  freeUpgrades.addEventListener("change", () => onFreeUpgradesChange(freeUpgrades.checked));
}
