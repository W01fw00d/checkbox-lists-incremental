import { formatNumber } from "../dom";
import "./point-particles.css";

interface Position {
  readonly x: number;
  readonly y: number;
}

/** Enough for any player. After a while in the background, the mice may earn a lot at once. */
const MAX_PARTICLES = 40;

/**
 * Returns a function that shows a change in points as a particle, by default where the player
 * just acted.
 */
export function createPointParticles(): (amount: number, position?: Position) => void {
  const getPosition = trackPlayer();
  const active = new Set<Position>();

  return (amount, position = getPosition()) => {
    if (active.size >= MAX_PARTICLES) return;
    // Changes made at once, such as a check and its bonus, go side by side.
    const slot = [...active].filter(({ x, y }) => x === position.x && y === position.y).length;

    const element = document.createElement("span");
    element.className = `particle ${amount < 0 ? "loss" : "gain"}`;
    element.textContent = `${amount < 0 ? "-" : "+"}${formatNumber(Math.abs(amount))}`;
    // The score already announces its changes.
    element.setAttribute("aria-hidden", "true");
    element.style.setProperty("--x", `${position.x}px`);
    element.style.setProperty("--y", `${position.y}px`);
    element.style.setProperty("--slot", String(slot));

    element.addEventListener("animationend", () => {
      element.remove();
      active.delete(position);
    });
    active.add(position);
    document.body.append(element);
  };
}

/** Returns a function that gives the cursor's position, or the focused control's for the keyboard. */
function trackPlayer(): () => Position {
  let pointer: Position | undefined;
  const followPointer = ({ clientX, clientY }: PointerEvent) => {
    pointer = { x: clientX, y: clientY };
  };
  // Capturing, so nothing on the page can hide these events.
  addEventListener("pointermove", followPointer, { capture: true });
  addEventListener("pointerdown", followPointer, { capture: true });
  addEventListener("keydown", () => (pointer = undefined), { capture: true });

  return () => {
    if (pointer) return { ...pointer };
    const { right, top, height } = (
      document.activeElement ?? document.body
    ).getBoundingClientRect();
    return { x: right, y: top + height / 2 };
  };
}
