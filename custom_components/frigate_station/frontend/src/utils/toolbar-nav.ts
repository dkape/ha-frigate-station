/**
 * Shared keyboard roving-tabindex navigation for ARIA role="toolbar" containers
 * following modern-web-guidance/toolbar best practices.
 */
export function handleToolbarKeydown(event: KeyboardEvent): void {
  const toolbar = event.currentTarget as HTMLElement | null;
  if (!toolbar) return;

  const buttons = Array.from(
    toolbar.querySelectorAll<HTMLButtonElement>("button"),
  );
  if (buttons.length === 0) return;

  const activeEl = (toolbar.getRootNode() as Document | ShadowRoot).activeElement;
  const currentIndex = buttons.indexOf(activeEl as HTMLButtonElement);
  if (currentIndex === -1) return;

  const vertical = toolbar.getAttribute("aria-orientation") === "vertical";
  const nextKey = vertical ? "ArrowDown" : "ArrowRight";
  const prevKey = vertical ? "ArrowUp" : "ArrowLeft";

  let targetIndex: number | null = null;
  if (event.key === nextKey) {
    targetIndex = (currentIndex + 1) % buttons.length;
  } else if (event.key === prevKey) {
    targetIndex = (currentIndex - 1 + buttons.length) % buttons.length;
  } else if (event.key === "Home") {
    targetIndex = 0;
  } else if (event.key === "End") {
    targetIndex = buttons.length - 1;
  }

  if (targetIndex === null) return;
  event.preventDefault();

  buttons.forEach((btn, idx) => {
    btn.tabIndex = idx === targetIndex ? 0 : -1;
  });
  buttons[targetIndex].focus();
}

/** Sync roving tabindex when a toolbar button receives focus via pointer or tab. */
export function handleToolbarFocusin(event: FocusEvent): void {
  const toolbar = event.currentTarget as HTMLElement | null;
  const target = event.target as HTMLElement | null;
  if (!toolbar || !target || target.tagName !== "BUTTON") return;

  const buttons = Array.from(
    toolbar.querySelectorAll<HTMLButtonElement>("button"),
  );
  if (!buttons.includes(target as HTMLButtonElement)) return;
  buttons.forEach((btn) => {
    btn.tabIndex = btn === target ? 0 : -1;
  });
}
