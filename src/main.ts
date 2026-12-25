import { ACHIEVEMENTS, LISTS, QUOTES, TRAPS, UPGRADES } from "./content";
import { Game } from "./core";
import { startLoop } from "./loop";
import { deleteSave, loadGame, saveGame } from "./storage";
import { createPointParticles } from "./ui/point-particles";
import { createView } from "./ui/view";

const MICE_SAVE_INTERVAL_MS = 5000;

const content = {
  lists: LISTS,
  upgrades: UPGRADES,
  traps: TRAPS,
  quotes: QUOTES,
  achievements: ACHIEVEMENTS,
};
const game = new Game(content, loadGame());

// Clicks are shown at once instead of waiting for the next frame. They are also saved at
// once, as the state is small enough to write every time.
const act = (action: () => boolean): boolean => {
  const accepted = action();
  if (accepted) saveGame(game.state);
  render();
  return accepted;
};
const debug = new URLSearchParams(location.search).has("debug");
const view = createView(content, debug, {
  onCheck: (index, box) => act(() => game.checkItem(index, box)),
  onEdit: (index, text) => act(() => game.fixTypo(index, text)),
  onSaveQuote: () => act(() => game.saveQuote()),
  onBuy: (upgradeId) => act(() => game.buyUpgrade(upgradeId)),
  onMiceLeaveTyposChange: (leave) => {
    game.setMiceLeaveTypos(leave);
    saveGame(game.state);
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
const render = () => view.update(game.state, game.freeUpgrades);

const showPoints = createPointParticles();
let away = false;
game.onPointsChange = (amount, mouse) => {
  if (mouse === undefined) return showPoints(amount);
  if (away) return; // The score is enough for what the mice did while nobody was looking.
  const position = view.getMousePosition(mouse);
  if (position) showPoints(amount, position);
};
game.onAchievement = view.announce;

// The mice make progress all the time, so theirs is only saved now and then.
const saveMice = () => {
  if (game.state.mice.length > 0) saveGame(game.state);
};
setInterval(saveMice, MICE_SAVE_INTERVAL_MS);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) saveMice();
});

render();
startLoop((dtMs, isAway) => {
  away = isAway;
  game.tick(dtMs);
}, render);
