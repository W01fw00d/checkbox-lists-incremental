import { LISTS, UPGRADES } from "./content";
import { Game } from "./core";
import { startLoop } from "./loop";
import { createPointParticles } from "./ui/point-particles";
import { createView } from "./ui/view";

const game = new Game(LISTS, UPGRADES);
game.onPointsChange = createPointParticles();

// Clicks are shown at once instead of waiting for the next frame.
const render = createView(UPGRADES, {
  onCheck: (index) => {
    const accepted = game.checkItem(index);
    render(game.state);
    return accepted;
  },
  onBuy: (upgradeId) => {
    game.buyUpgrade(upgradeId);
    render(game.state);
  },
});

render(game.state);
startLoop(
  (dtMs) => game.tick(dtMs),
  () => render(game.state)
);
