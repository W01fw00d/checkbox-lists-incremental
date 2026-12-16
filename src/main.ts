import { LISTS } from "./content/lists";
import { Game } from "./core/game";
import { startLoop } from "./loop";
import { createView } from "./ui/view";

const game = new Game(LISTS);

const render = createView((index) => {
  const accepted = game.checkItem(index);
  render(game.state); // Show clicks at once instead of waiting for the next frame.
  return accepted;
});

render(game.state);
startLoop(
  (dtMs) => game.tick(dtMs),
  () => render(game.state)
);
