import { MOUSE_CLICK_MS, type Mouse, type MouseTarget } from "../../core";
import "./mice.css";

interface Position {
  readonly x: number;
  readonly y: number;
}

/** Share of the time for a click that a mouse is moving. Then it stays on its target. */
const MOVING_SHARE = 0.75;

export interface Mice {
  /** Draws every mouse on its way to its target. */
  update(mice: readonly Mouse[], getTarget: (target: MouseTarget) => HTMLElement | undefined): void;
  /** Where a mouse is on screen, or undefined if it can't be seen. */
  getPosition(index: number): Position | undefined;
}

interface ShownMouse {
  readonly element: SVGElement;
  /** Where it was when it chose its target. */
  from: Position;
  now: Position;
  movedMs: number;
}

/** Shows the mice over the container, which has to be positioned. */
export function createMice(container: HTMLElement): Mice {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  // Positions are relative to the container, so that mice at rest move with it.
  const shown: ShownMouse[] = [];

  const add = () => {
    const template = document.createElement("template");
    template.innerHTML = `<svg class="mouse" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 2l6.5 18 3-7.5 7.5-3z" /></svg>`;
    const element = template.content.firstElementChild as SVGElement;
    const start = { x: container.clientWidth / 2, y: container.clientHeight };
    shown.push({ element, from: start, now: start, movedMs: 0 });
  };

  return {
    update(mice, getTarget) {
      if (!container.checkVisibility()) return;
      while (shown.length < mice.length) add();
      for (const { element } of shown.splice(mice.length)) element.remove();

      mice.forEach(({ target, movedMs }, index) => {
        const mouse = shown[index]!;
        if (!mouse.element.isConnected) container.append(mouse.element);
        const box = target === null ? undefined : getTarget(target)?.getBoundingClientRect();
        if (movedMs < mouse.movedMs) mouse.from = mouse.now; // It has chosen another target.
        mouse.movedMs = movedMs;
        if (box) {
          const origin = container.getBoundingClientRect();
          const x = box.x + box.width / 2 - origin.x;
          const y = box.y + box.height / 2 - origin.y;
          const done = Math.min(1, movedMs / (MOUSE_CLICK_MS * MOVING_SHARE));
          const share = reducedMotion.matches ? 1 : done * done * (3 - 2 * done);
          mouse.now = {
            x: mouse.from.x + (x - mouse.from.x) * share,
            y: mouse.from.y + (y - mouse.from.y) * share,
          };
        }
        mouse.element.style.transform = `translate(${mouse.now.x}px, ${mouse.now.y}px)`;
      });
    },
    getPosition(index) {
      const mouse = shown[index];
      if (!mouse || !container.checkVisibility()) return undefined;
      const origin = container.getBoundingClientRect();
      return { x: origin.x + mouse.now.x, y: origin.y + mouse.now.y };
    },
  };
}
