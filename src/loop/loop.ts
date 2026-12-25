export const STEP_MS = 50;

/**
 * A frame this late means that the page wasn't on screen, as browsers draw no frames in a
 * background tab or while the computer sleeps.
 */
export const AWAY_MS = 500;

/** Advances the game. Also told whether it is catching up on time the player didn't see. */
export type Update = (dtMs: number, away: boolean) => void;

/**
 * Turns elapsed real time into fixed-size steps. Game
 * speed is then independent of frame rate, and a slow frame or a background tab
 * is caught up rather than lost.
 */
export function createStepper(update: Update): (elapsedMs: number) => void {
  let pendingMs = 0;
  return (elapsedMs) => {
    const away = elapsedMs >= AWAY_MS;
    pendingMs += elapsedMs;
    while (pendingMs >= STEP_MS) {
      pendingMs -= STEP_MS;
      update(STEP_MS, away);
    }
  };
}

export function startLoop(update: Update, render: () => void): void {
  const advance = createStepper(update);
  let last = performance.now();

  const frame = () => {
    const now = performance.now();
    advance(now - last);
    last = now;
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
