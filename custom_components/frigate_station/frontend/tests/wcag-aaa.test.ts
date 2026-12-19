import { describe, expect, it } from "vitest";
import {
  obsidianThemeStyles,
  WCAG_AAA_HUD_TOKENS,
} from "../src/styles/tokens.js";

interface Rgb {
  r: number;
  g: number;
  b: number;
  a: number;
}

function parseColor(input: string): Rgb {
  const s = input.trim();
  if (s.startsWith("#")) {
    const hex = s.slice(1);
    const full =
      hex.length === 3
        ? hex
            .split("")
            .map((ch) => ch + ch)
            .join("")
        : hex;
    return {
      r: parseInt(full.slice(0, 2), 16),
      g: parseInt(full.slice(2, 4), 16),
      b: parseInt(full.slice(4, 6), 16),
      a: 1,
    };
  }
  const match = s.match(
    /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)$/i,
  );
  if (!match) {
    throw new Error(`Unsupported color format: ${input}`);
  }
  return {
    r: Number(match[1]),
    g: Number(match[2]),
    b: Number(match[3]),
    a: match[4] !== undefined ? Number(match[4]) : 1,
  };
}

function compositeOver(bg: Rgb, frame: Rgb): Rgb {
  return {
    r: bg.a * bg.r + (1 - bg.a) * frame.r,
    g: bg.a * bg.g + (1 - bg.a) * frame.g,
    b: bg.a * bg.b + (1 - bg.a) * frame.b,
    a: 1,
  };
}

function channelLuminance(c255: number): number {
  const s = c255 / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(rgb: Rgb): number {
  return (
    0.2126 * channelLuminance(rgb.r) +
    0.7152 * channelLuminance(rgb.g) +
    0.0722 * channelLuminance(rgb.b)
  );
}

export function computeWcagContrastRatio(
  fgColor: string,
  bgColor: string,
  frameColor: string,
): number {
  const fg = parseColor(fgColor);
  const bg = compositeOver(parseColor(bgColor), parseColor(frameColor));
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("WCAG AAA HUD contrast matrix (>= 7:1 text, >= 3:1 focus)", () => {
  it("passes contrast requirements over both pure white (#FFFFFF) and pure black (#000000) frames", () => {
    expect(WCAG_AAA_HUD_TOKENS.length).toBeGreaterThanOrEqual(14);
    for (const token of WCAG_AAA_HUD_TOKENS) {
      const overWhite = computeWcagContrastRatio(token.fg, token.bg, "#ffffff");
      const overBlack = computeWcagContrastRatio(token.fg, token.bg, "#000000");
      expect(
        overWhite,
        `${token.id} over #FFFFFF (${overWhite.toFixed(2)}:1 < ${token.minRatio}:1)`,
      ).toBeGreaterThanOrEqual(token.minRatio);
      expect(
        overBlack,
        `${token.id} over #000000 (${overBlack.toFixed(2)}:1 < ${token.minRatio}:1)`,
      ).toBeGreaterThanOrEqual(token.minRatio);
    }
  });

  it("never uses opacity < 1 on disabled HUD buttons and supports forced-colors", () => {
    const cssText = obsidianThemeStyles.cssText;
    expect(cssText).not.toContain("opacity: 0.45");
    expect(cssText).toContain("opacity: 1");
    expect(cssText).toContain("@media (forced-colors: active)");
    expect(cssText).toContain(".sr-only");
  });
});
