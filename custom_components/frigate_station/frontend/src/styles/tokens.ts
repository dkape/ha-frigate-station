import { css } from "lit";

export interface WcagContrastToken {
  id: string;
  fg: string;
  bg: string;
  minRatio: number;
}

/**
 * Contrast token matrix verified against #FFFFFF (daylight/snow) and #000000 (night)
 * for WCAG 2.1/2.2 AAA (>= 7:1 text, >= 3:1 focus indicators).
 */
export const WCAG_AAA_HUD_TOKENS: readonly WcagContrastToken[] = [
  { id: "hudStandard", fg: "#ffffff", bg: "rgba(5, 8, 15, 0.92)", minRatio: 7.0 },
  { id: "hudSecondary", fg: "#e2e8f0", bg: "rgba(5, 8, 15, 0.92)", minRatio: 7.0 },
  { id: "toggleActive", fg: "#ecfdf5", bg: "rgba(4, 47, 36, 0.94)", minRatio: 7.0 },
  { id: "toggleInactive", fg: "#f1f5f9", bg: "rgba(15, 23, 42, 0.94)", minRatio: 7.0 },
  { id: "btnPrimary", fg: "#ecfeff", bg: "rgba(8, 51, 68, 0.94)", minRatio: 7.0 },
  { id: "btnDanger", fg: "#fff1f2", bg: "rgba(69, 10, 10, 0.95)", minRatio: 7.0 },
  { id: "pillLive", fg: "#ecfdf5", bg: "rgba(4, 47, 36, 0.94)", minRatio: 7.0 },
  { id: "pillAlert", fg: "#fff1f2", bg: "rgba(69, 10, 10, 0.95)", minRatio: 7.0 },
  { id: "pillDetection", fg: "#fef3c7", bg: "rgba(69, 26, 3, 0.95)", minRatio: 7.0 },
  { id: "pillAudioPtt", fg: "#faf5ff", bg: "rgba(59, 7, 100, 0.94)", minRatio: 7.0 },
  { id: "pillVod", fg: "#ecfeff", bg: "rgba(8, 51, 68, 0.94)", minRatio: 7.0 },
  { id: "pillFace", fg: "#faf5ff", bg: "rgba(59, 7, 100, 0.94)", minRatio: 7.0 },
  { id: "pillLpr", fg: "#ecfeff", bg: "rgba(8, 51, 68, 0.94)", minRatio: 7.0 },
  { id: "pillZone", fg: "#fef3c7", bg: "rgba(69, 26, 3, 0.95)", minRatio: 7.0 },
  { id: "pillMotion", fg: "#fff1f2", bg: "rgba(69, 10, 10, 0.95)", minRatio: 7.0 },
  { id: "btnDisabled", fg: "#cbd5e1", bg: "rgba(15, 23, 42, 0.94)", minRatio: 7.0 },
  { id: "zoneLabelBadge", fg: "#ffffff", bg: "rgba(5, 8, 15, 0.94)", minRatio: 7.0 },
  { id: "focusRingVsDark", fg: "#38bdf8", bg: "#05080f", minRatio: 3.0 },
  { id: "focusRingVsElevated", fg: "#38bdf8", bg: "#1a2332", minRatio: 3.0 },
];

/** Obsidian Glass design tokens & shared WCAG AAA high-contrast HUD primitives. */
export const obsidianThemeStyles = css`
  :host {
    --fs-bg-canvas: #0b0f17;
    --fs-bg-surface: #121824;
    --fs-bg-elevated: #1a2332;
    --fs-bg-hover: #222e42;
    --fs-glass-hud: rgba(5, 8, 15, 0.92);
    --fs-glass-border: rgba(255, 255, 255, 0.18);
    --fs-border-subtle: rgba(148, 163, 184, 0.18);
    --fs-border-hairline: rgba(255, 255, 255, 0.10);

    --fs-space-xs: 4px;
    --fs-space-sm: 6px;
    --fs-space-md: 8px;
    --fs-space-lg: 12px;

    --fs-text-primary: #ffffff;
    --fs-text-secondary: #e2e8f0;
    --fs-text-muted: #cbd5e1;

    --fs-accent-live: #34d399;
    --fs-accent-live-bg: rgba(4, 47, 36, 0.94);
    --fs-alert: #f87171;
    --fs-alert-bg: rgba(69, 10, 10, 0.95);
    --fs-detection: #fbbf24;
    --fs-detection-bg: rgba(69, 26, 3, 0.95);
    --fs-motion: #3b82f6;
    --fs-audio: #c084fc;
    --fs-audio-bg: rgba(59, 7, 100, 0.94);
    --fs-export: #22d3ee;

    --fs-radius-sm: 8px;
    --fs-radius-md: 12px;
    --fs-radius-lg: 16px;
    --fs-radius-pill: 999px;

    --fs-focus-ring: 2px solid #38bdf8;
    --fs-touch-min: 44px;

    color: var(--fs-text-primary);
    font-family: var(--paper-font-body1_-_font-family, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
    box-sizing: border-box;
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  @media (pointer: coarse), (max-width: 600px), (max-width: 820px) and (orientation: portrait) {
    :host {
      --fs-touch-min: 48px;
    }
  }

  .sr-only {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }

  .fs-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-inline-size: 36px;
    min-block-size: 36px;
    padding-inline: 11px;
    padding-block: 5px;
    border-radius: var(--fs-radius-sm);
    border: 1px solid rgba(255, 255, 255, 0.10);
    background: rgba(255, 255, 255, 0.06);
    color: var(--fs-text-primary);
    font-size: 0.82rem;
    font-weight: 600;
    line-height: 1.2;
    cursor: pointer;
    user-select: none;
    white-space: nowrap;
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
  }

  @media (prefers-reduced-motion: no-preference) {
    .fs-btn {
      transition: background-color 140ms ease, border-color 140ms ease, transform 100ms ease;
    }
  }

  @media (hover: hover) {
    .fs-btn:hover:not([aria-disabled="true"]):not(:disabled) {
      background: rgba(255, 255, 255, 0.12);
      border-color: rgba(255, 255, 255, 0.22);
    }
  }

  .fs-btn:focus-visible {
    outline: var(--fs-focus-ring);
    outline-offset: 2px;
    box-shadow: 0 0 0 4px #05080f;
  }

  .fs-btn[aria-pressed="true"] {
    background: rgba(16, 185, 129, 0.16);
    border: 1px solid rgba(52, 211, 153, 0.42);
    color: #ecfdf5;
  }

  .fs-btn--primary {
    background: rgba(8, 51, 68, 0.94);
    border-color: #22d3ee;
    color: #ecfeff;
  }

  .fs-btn--danger {
    background: rgba(69, 10, 10, 0.95);
    border-color: #f87171;
    color: #fff1f2;
  }

  .fs-btn--ptt-active {
    background: rgba(59, 7, 100, 0.94);
    border: 2px solid #c084fc;
    color: #faf5ff;
  }

  .fs-btn--compact {
    min-inline-size: 32px;
    min-block-size: 32px;
    padding-inline: 8px;
    padding-block: 4px;
    font-size: 0.76rem;
    border-radius: 7px;
  }

  @media (pointer: coarse), (max-width: 600px) {
    .fs-btn--compact {
      min-inline-size: 36px;
      min-block-size: 36px;
    }
  }

  .fs-btn--subtle {
    border: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.05);
    color: var(--fs-text-secondary);
    min-block-size: 32px;
    padding-inline: 10px;
    padding-block: 4px;
    font-size: 0.78rem;
  }

  .fs-chip {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-block-size: 28px;
    padding: 3px 10px;
    border-radius: var(--fs-radius-pill);
    border: 1px solid rgba(255, 255, 255, 0.10);
    background: rgba(255, 255, 255, 0.05);
    color: var(--fs-text-secondary);
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.2;
    cursor: pointer;
    user-select: none;
    white-space: nowrap;
  }

  @media (pointer: coarse), (max-width: 600px) {
    .fs-chip {
      min-block-size: 32px;
    }
  }

  .fs-chip:focus-visible {
    outline: var(--fs-focus-ring);
    outline-offset: 2px;
  }

  .fs-chip[aria-pressed="true"] {
    background: rgba(16, 185, 129, 0.16);
    border-color: rgba(52, 211, 153, 0.42);
    color: #ecfdf5;
  }

  @media (hover: hover) {
    .fs-chip:hover:not(:disabled) {
      background: var(--fs-bg-hover);
      border-color: rgba(255, 255, 255, 0.3);
    }
  }

  .fs-segmented {
    display: inline-flex;
    align-items: center;
    padding: 3px;
    border-radius: 10px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.04);
    gap: 2px;
    max-inline-size: 100%;
  }

  .fs-segmented__btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-block-size: 28px;
    padding: 4px 10px;
    border-radius: 7px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--fs-text-muted);
    font-size: 0.78rem;
    font-weight: 600;
    line-height: 1.2;
    cursor: pointer;
    white-space: nowrap;
  }

  @media (pointer: coarse), (max-width: 600px) {
    .fs-segmented__btn {
      min-block-size: 32px;
    }
  }

  .fs-segmented__btn:focus-visible {
    outline: var(--fs-focus-ring);
    outline-offset: 1px;
  }

  .fs-segmented__btn[aria-pressed="true"],
  .fs-segmented__btn[aria-selected="true"] {
    background: rgba(255, 255, 255, 0.12);
    border-color: rgba(255, 255, 255, 0.14);
    color: #ffffff;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
  }

  /* Never lower opacity below 1 on HUD buttons; keeps >= 7:1 over bright frames. */
  .fs-btn[aria-disabled="true"],
  .fs-btn:disabled {
    opacity: 1;
    background: rgba(15, 23, 42, 0.94);
    border: 1px dashed #64748b;
    color: #cbd5e1;
    cursor: not-allowed;
  }

  .fs-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: var(--fs-radius-pill);
    border: 1px solid var(--fs-glass-border);
    background: var(--fs-glass-hud);
    color: var(--fs-text-primary);
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.02em;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9);
  }

  .fs-pill--live {
    border-color: #34d399;
    background: rgba(4, 47, 36, 0.94);
    color: #ecfdf5;
  }

  .fs-pill--alert,
  .fs-pill--offline {
    border-color: #f87171;
    background: rgba(69, 10, 10, 0.95);
    color: #fff1f2;
  }

  .fs-pill--detection {
    border-color: #fbbf24;
    background: rgba(69, 26, 3, 0.95);
    color: #fef3c7;
  }

  .fs-pill--audio {
    border-color: #c084fc;
    background: rgba(59, 7, 100, 0.94);
    color: #faf5ff;
  }

  .fs-pill--vod {
    border-color: #22d3ee;
    background: rgba(8, 51, 68, 0.94);
    color: #ecfeff;
  }

  .fs-dot {
    display: inline-block;
    inline-size: 8px;
    block-size: 8px;
    border-radius: 50%;
    background: currentColor;
  }

  .fs-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 12px;
    border-radius: var(--fs-radius-sm);
    border: 1px solid #f87171;
    background: rgba(69, 10, 10, 0.95);
    color: #fff1f2;
    font-size: 0.84rem;
    font-weight: 600;
    min-inline-size: 0;
    max-inline-size: 100%;
    word-break: break-word;
  }

  .fs-banner--warning {
    border-color: #fbbf24;
    background: rgba(69, 26, 3, 0.95);
    color: #fef3c7;
  }

  @media (forced-colors: active) {
    .fs-btn,
    .fs-pill,
    .fs-banner {
      border: 2px solid ButtonText;
      forced-color-adjust: none;
    }

    .fs-btn[aria-pressed="true"],
    .fs-btn--ptt-active {
      background: Highlight;
      color: HighlightText;
    }
  }
`;
