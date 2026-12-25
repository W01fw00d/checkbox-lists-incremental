/**
 * Makes Tab and Shift+Tab cycle through the controls inside the container, and
 * enter it from anywhere else on the page. Controls outside it can't be reached
 * with Tab, so the container must hold every control the player needs. While a
 * modal dialog is open, it takes the place of the container.
 */
export function trapFocus(page: HTMLElement): void {
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || event.ctrlKey || event.altKey || event.metaKey) return;

    const container = document.querySelector<HTMLElement>("dialog[open]") ?? page;
    // Looked up on every press because lists and views change during play.
    const controls = [...container.querySelectorAll<HTMLElement>("input, button")].filter(
      (control) => control.tabIndex >= 0 && control.checkVisibility()
    );
    const active = document.activeElement;

    // Within the container the browser's own Tab order is right, except at the ends. The focused
    // control may not be in the list itself, such as an item that was just checked.
    const ahead = event.shiftKey
      ? Node.DOCUMENT_POSITION_PRECEDING
      : Node.DOCUMENT_POSITION_FOLLOWING;
    const leaving =
      !active ||
      !container.contains(active) ||
      !controls.some((control) => active.compareDocumentPosition(control) & ahead);
    if (!leaving) return;

    event.preventDefault();
    controls.at(event.shiftKey ? -1 : 0)?.focus();
  });
}
