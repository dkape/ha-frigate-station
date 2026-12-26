import type { ActiveTab } from "../types.js";

export interface GlobalShortcutContext {
  activeTab: ActiveTab;
  hasFocusedCamera: boolean;
}

export type GlobalShortcutAction =
  | { type: "return_live" }
  | { type: "toggle_play_pause" }
  | { type: "seek_step"; deltaSeconds: number }
  | { type: "toggle_birdseye" }
  | { type: "toggle_mute" }
  | { type: "focus_camera"; index: number }
  | { type: "escape" };

interface EventNodeLike {
  tagName?: string;
  isContentEditable?: boolean;
  getAttribute?(name: string): string | null;
  hasAttribute?(name: string): boolean;
}

const SPACE_INTERACTIVE_ROLES = new Set([
  "button",
  "tab",
  "slider",
  "menuitem",
  "switch",
  "checkbox",
]);

function isSpaceKey(event: KeyboardEvent): boolean {
  return event.code === "Space" || event.key === " ";
}

function isArrowHorizontalKey(event: KeyboardEvent): boolean {
  return event.key === "ArrowLeft" || event.key === "ArrowRight";
}

/**
 * Inspect `event.composedPath()` (Shadow-DOM-safe) to determine if the event
 * originated from a text input, open dialog, or interactive control that owns
 * the pressed key.
 */
export function isInteractiveEventOrigin(event: KeyboardEvent): boolean {
  const path =
    typeof event.composedPath === "function"
      ? event.composedPath()
      : event.target
        ? [event.target]
        : [];
  const spaceKey = isSpaceKey(event);
  const arrowKey = isArrowHorizontalKey(event);

  for (const rawNode of path) {
    if (!rawNode || typeof rawNode !== "object") continue;
    const node = rawNode as EventNodeLike;
    const tag = typeof node.tagName === "string" ? node.tagName.toUpperCase() : "";
    if (!tag) continue;

    if (tag === "DIALOG" && node.hasAttribute?.("open")) {
      return true;
    }

    if (
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      Boolean(node.isContentEditable) ||
      node.getAttribute?.("contenteditable") === "true"
    ) {
      return true;
    }

    const role = node.getAttribute?.("role")?.toLowerCase() ?? "";

    if (spaceKey) {
      if (
        tag === "BUTTON" ||
        (tag === "A" && Boolean(node.hasAttribute?.("href"))) ||
        SPACE_INTERACTIVE_ROLES.has(role)
      ) {
        return true;
      }
    }

    if (arrowKey && (role === "toolbar" || role === "slider")) {
      return true;
    }
  }

  return false;
}

export function resolveGlobalShortcut(
  event: KeyboardEvent,
  ctx: GlobalShortcutContext,
): GlobalShortcutAction | null {
  if (event.defaultPrevented) {
    return null;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return null;
  }
  if (isInteractiveEventOrigin(event)) {
    return null;
  }
  if (ctx.activeTab !== "monitor") {
    return null;
  }

  if (event.key === "l" || event.key === "L") {
    return { type: "return_live" };
  }
  if (isSpaceKey(event)) {
    return { type: "toggle_play_pause" };
  }
  if (event.key === "ArrowLeft") {
    return { type: "seek_step", deltaSeconds: event.shiftKey ? -30 : -10 };
  }
  if (event.key === "ArrowRight") {
    return { type: "seek_step", deltaSeconds: event.shiftKey ? 30 : 10 };
  }
  if (event.key === "b" || event.key === "B") {
    return { type: "toggle_birdseye" };
  }
  if (event.key === "m" || event.key === "M") {
    return { type: "toggle_mute" };
  }
  if (
    event.key === "1" ||
    event.key === "2" ||
    event.key === "3" ||
    event.key === "4"
  ) {
    return { type: "focus_camera", index: Number(event.key) - 1 };
  }
  if (event.key === "Escape" && ctx.hasFocusedCamera) {
    return { type: "escape" };
  }

  return null;
}
