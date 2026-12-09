import { describe, expect, it } from "vitest";
import { boardThemes } from "./boardThemes";

function channel(value: number) {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return (
    0.2126 * channel((n >> 16) & 255) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255)
  );
}

// WCAG contrast ratio: angka ubin harus tajam di HP 320px maupun desktop.
function contrast(a: string, b: string) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

describe("boardThemes", () => {
  it("menyediakan enam tema sesuai panduan", () => {
    expect(boardThemes.map((theme) => theme.slug)).toEqual([
      "tropical_jungle",
      "underwater_ocean",
      "galaxy_space",
      "healthy_picnic",
      "snow_kingdom",
      "treasure_map",
    ]);
    expect(boardThemes.every((theme, index) => theme.id === index)).toBe(true);
  });

  it("kontras angka ubin tajam lewat teks atau garis tepi", () => {
    for (const theme of boardThemes) {
      theme.tiles.forEach((tile, index) => {
        const byText = contrast(tile.text, tile.bg);
        const byStroke = tile.stroke ? contrast(tile.stroke, tile.bg) : 0;
        expect(
          Math.max(byText, byStroke),
          `${theme.slug} tile ${index} (${tile.bg})`,
        ).toBeGreaterThanOrEqual(3);
      });
    }
  });

  it("setiap tema melengkapi latar, bingkai, tangga, ular, dan penanda petak 100", () => {
    for (const theme of boardThemes) {
      expect(theme.pageBg.length).toBeGreaterThan(0);
      expect(theme.frameBg.length).toBeGreaterThan(0);
      expect(theme.tiles.length).toBeGreaterThanOrEqual(4);
      expect(theme.tile100.length).toBeGreaterThan(0);
      expect(theme.snakeFilter.length).toBeGreaterThan(0);
      expect(theme.ladderStyle).toBeGreaterThanOrEqual(0);
      expect(theme.ladderStyle).toBeLessThan(6);
    }
  });

  it("tidak monoton: latar dan gaya tangga berbeda antar tema", () => {
    expect(new Set(boardThemes.map((theme) => theme.pageBg)).size).toBe(
      boardThemes.length,
    );
    expect(new Set(boardThemes.map((theme) => theme.ladderStyle)).size).toBe(
      boardThemes.length,
    );
    expect(new Set(boardThemes.map((theme) => theme.tile100)).size).toBe(
      boardThemes.length,
    );
  });
});