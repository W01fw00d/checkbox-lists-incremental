import { isGameState, migrateSave, type GameState } from "../core";

const KEY = "checkbox-lists-incremental";

/** Returns the saved game, or undefined if there is none that can be resumed. */
export function loadGame(): GameState | undefined {
  try {
    const state = migrateSave(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    return isGameState(state) ? state : undefined;
  } catch {
    return undefined; // Damaged data, or the browser blocks storage.
  }
}

export function saveGame(state: Readonly<GameState>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage is full or blocked. The game can still be played, just not resumed.
  }
}

export function deleteSave(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Storage is blocked, so nothing was saved.
  }
}
