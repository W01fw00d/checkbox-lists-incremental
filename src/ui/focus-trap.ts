/**
 * Makes Tab and Shift+Tab cycle through the controls inside the container, and
 * enter it from anywhere else on the page. Controls outside it can't be reached
 * with Tab, so the container must hold every control the player needs.
 */
export function trapFocus(container: HTMLElement): void {
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || event.ctrlKey || event.altKey || event.metaKey) return;

    // Looked up on every press because lists and views change during play.
    const controls = [...container.querySelectorAll<HTMLElement>("input, button")].filter(
      (control) => control.checkVisibility()
    );
    const first = controls[0];
    const last = controls[controls.length - 1];
    const active = document.activeElement;

    // Within the container the browser's own Tab order is right, except at the ends.
    const leaving = !container.contains(active) || active === (event.shiftKey ? first : last);
    if (!leaving) return;

    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  });
}
