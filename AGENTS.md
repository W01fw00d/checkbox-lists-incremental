# Working on this project

See [README.md](README.md) for the commands.

## Architecture

State flows one way: a click or a loop step changes the state through `Game`, then the view draws it.

What the state alone can't tell, such as a check and a bonus earned at once, `Game` reports through `onPointsChange`.

| Path           | Responsibility                                                   |
| -------------- | ---------------------------------------------------------------- |
| `src/content/` | Lists and upgrades, as plain data                                |
| `src/core/`    | State and rules. Never uses the DOM, so it is tested without one |
| `src/loop/`    | Central loop: advances the game in fixed steps, then renders     |
| `src/storage/` | Saves the state in the browser and loads it                      |
| `src/ui/`      | Draws the state and reports clicks. Never changes the state      |
| `src/main.ts`  | Connects the parts                                               |

## Modules

Each folder is a module that holds everything it needs: code, styles and tests. Its `index.ts` exports what other modules may use, and they import the folder, never a file inside it:

```ts
import { createShop } from "../shop";
```

Files directly in `src/ui/` are shared: helpers, the icon, and `base.css` for page-wide styles.

## Saving

`main.ts` saves after every check and purchase, the only things that make progress. If something makes progress by itself, such as auto-clickers, save that on a timer and when the page is hidden instead of on every step.

`isGameState` decides whether saved data can be resumed. Update it with every change to `GameState`, or older saves break the game.

The game is in alpha, so don't migrate older saves: the ones that no longer fit `GameState` are dropped, and the player starts a new game.

## Where auto-clickers fit

- State: an array of cursors in `GameState`, each with a target item **index** and its progress.
- Logic: one more system called from `Game.tick`. It clicks through `checkItem`, like the player does.
- View: turns each cursor's target and progress into a position on screen. Pixels stay out of `core`.
