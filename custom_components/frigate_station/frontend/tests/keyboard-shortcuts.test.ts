import { describe, expect, it } from "vitest";
import { resolveGlobalShortcut } from "../src/utils/keyboard-shortcuts.js";

function makeKeyEvent(
  key: string,
  opts: {
    code?: string;
    shiftKey?: boolean;
    ctrlKey?: boolean;
    metaKey?: boolean;
    altKey?: boolean;
    defaultPrevented?: boolean;
    path?: Array<{
      tagName: string;
      isContentEditable?: boolean;
      attrs?: Record<string, string>;
    }>;
  } = {},
): KeyboardEvent {
  const pathNodes = (opts.path ?? []).map((n) => ({
    tagName: n.tagName,
    isContentEditable: Boolean(n.isContentEditable),
    getAttribute: (name: string) => n.attrs?.[name] ?? null,
    hasAttribute: (name: string) => Boolean(n.attrs && name in n.attrs),
  }));
  return {
    key,
    code: opts.code ?? key,
    shiftKey: Boolean(opts.shiftKey),
    ctrlKey: Boolean(opts.ctrlKey),
    metaKey: Boolean(opts.metaKey),
    altKey: Boolean(opts.altKey),
    defaultPrevented: Boolean(opts.defaultPrevented),
    composedPath: () => pathNodes,
  } as unknown as KeyboardEvent;
}

describe("keyboard-shortcuts (Shadow-DOM-safe)", () => {
  const monitorCtx = { activeTab: "monitor" as const, hasFocusedCamera: true };

  it("blocks shortcuts when originating inside Shadow DOM input/textarea/open dialog", () => {
    const inputEv = makeKeyEvent("l", {
      path: [{ tagName: "INPUT" }, { tagName: "FS-EVENT-EXPLORER" }],
    });
    expect(resolveGlobalShortcut(inputEv, monitorCtx)).toBeNull();

    const dialogEv = makeKeyEvent(" ", {
      code: "Space",
      path: [{ tagName: "DIALOG", attrs: { open: "" } }],
    });
    expect(resolveGlobalShortcut(dialogEv, monitorCtx)).toBeNull();
  });

  it("blocks Space on focused buttons/tabs/sliders so native activation/PTT still works", () => {
    const btnSpace = makeKeyEvent(" ", {
      code: "Space",
      path: [{ tagName: "BUTTON" }, { tagName: "FS-CAMERA-TILE" }],
    });
    expect(resolveGlobalShortcut(btnSpace, monitorCtx)).toBeNull();

    const pttSpace = makeKeyEvent(" ", {
      code: "Space",
      path: [{ tagName: "DIV", attrs: { role: "button" } }],
    });
    expect(resolveGlobalShortcut(pttSpace, monitorCtx)).toBeNull();
  });

  it("blocks ArrowLeft/ArrowRight inside role=toolbar or role=slider", () => {
    const toolbarArrow = makeKeyEvent("ArrowLeft", {
      path: [{ tagName: "NAV", attrs: { role: "toolbar" } }],
    });
    expect(resolveGlobalShortcut(toolbarArrow, monitorCtx)).toBeNull();

    const sliderArrow = makeKeyEvent("ArrowRight", {
      path: [{ tagName: "DIV", attrs: { role: "slider" } }],
    });
    expect(resolveGlobalShortcut(sliderArrow, monitorCtx)).toBeNull();
  });

  it("resolves L, Space, Arrows (±10s / Shift ±30s), B, M, 1-4, Escape in monitor tab", () => {
    expect(resolveGlobalShortcut(makeKeyEvent("l"), monitorCtx)).toEqual({
      type: "return_live",
    });
    expect(
      resolveGlobalShortcut(makeKeyEvent(" ", { code: "Space" }), monitorCtx),
    ).toEqual({
      type: "toggle_play_pause",
    });
    expect(resolveGlobalShortcut(makeKeyEvent("ArrowLeft"), monitorCtx)).toEqual({
      type: "seek_step",
      deltaSeconds: -10,
    });
    expect(
      resolveGlobalShortcut(makeKeyEvent("ArrowRight", { shiftKey: true }), monitorCtx),
    ).toEqual({
      type: "seek_step",
      deltaSeconds: 30,
    });
    expect(resolveGlobalShortcut(makeKeyEvent("b"), monitorCtx)).toEqual({
      type: "toggle_birdseye",
    });
    expect(resolveGlobalShortcut(makeKeyEvent("m"), monitorCtx)).toEqual({
      type: "toggle_mute",
    });
    expect(resolveGlobalShortcut(makeKeyEvent("2"), monitorCtx)).toEqual({
      type: "focus_camera",
      index: 1,
    });
    expect(resolveGlobalShortcut(makeKeyEvent("Escape"), monitorCtx)).toEqual({
      type: "escape",
    });
    expect(
      resolveGlobalShortcut(makeKeyEvent("Escape"), {
        activeTab: "monitor",
        hasFocusedCamera: false,
      }),
    ).toBeNull();
  });

  it("ignores shortcuts outside monitor tab or with modifiers", () => {
    expect(
      resolveGlobalShortcut(makeKeyEvent("l"), {
        activeTab: "events",
        hasFocusedCamera: false,
      }),
    ).toBeNull();
    expect(
      resolveGlobalShortcut(makeKeyEvent("l", { ctrlKey: true }), monitorCtx),
    ).toBeNull();
  });
});
