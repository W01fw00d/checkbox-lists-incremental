import { LISTS, TRAPS, UPGRADES } from "./content";
import { Game } from "./core";
import { startLoop } from "./loop";
import { deleteSave, loadGame, saveGame } from "./storage";
import { createPointParticles } from "./ui/point-particles";
import { createView } from "./ui/view";

const game = new Game({ lists: LISTS, upgrades: UPGRADES, traps: TRAPS }, loadGame());
game.onPointsChange = createPointParticles();

// Clicks are shown at once instead of waiting for the next frame. They are also saved at
// once: only they make progress, and the state is small enough to write every time.
const debug = new URLSearchParams(location.search).has("debug");
const updateView = createView(UPGRADES, debug, {
  onCheck: (index, box) => {
    const accepted = game.checkItem(index, box);
    if (accepted) saveGame(game.state);
    render();
    return accepted;
  },
  onBuy: (upgradeId) => {
    if (game.buyUpgrade(upgradeId)) saveGame(game.state);
    render();
  },
  onDeleteSave: () => {
    deleteSave();
    game.reset();
    render();
  },
  onFreeUpgradesChange: (free) => {
    game.freeUpgrades = free;
    render();
  },
});
const render = () => updateView(game.state, game.freeUpgrades);

render();
startLoop((dtMs) => game.tick(dtMs), render);
