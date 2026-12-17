import { LISTS, UPGRADES } from "./content";
import { Game } from "./core";
import { startLoop } from "./loop";
import { deleteSave, loadGame, saveGame } from "./storage";
import { createPointParticles } from "./ui/point-particles";
import { createView } from "./ui/view";

const game = new Game(LISTS, UPGRADES, loadGame());
game.onPointsChange = createPointParticles();

// Clicks are shown at once instead of waiting for the next frame. They are also saved at
// once: only they make progress, and the state is small enough to write every time.
const render = createView(UPGRADES, {
  onCheck: (index) => {
    const accepted = game.checkItem(index);
    if (accepted) saveGame(game.state);
    render(game.state);
    return accepted;
  },
  onBuy: (upgradeId) => {
    if (game.buyUpgrade(upgradeId)) saveGame(game.state);
    render(game.state);
  },
  onDeleteSave: () => {
    deleteSave();
    game.reset();
    render(game.state);
  },
});

render(game.state);
startLoop(
  (dtMs) => game.tick(dtMs),
  () => render(game.state)
);
