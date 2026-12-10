import { describe, expect, it } from "vitest";
import { buildIconPng, ICON_SIZES } from "../build/pwaIcons";

describe("ikon PWA", () => {
  it.each([...ICON_SIZES])(
    "menghasilkan PNG %i x %i yang valid",
    async (size) => {
      const png = await buildIconPng(size);
      expect(Array.from(png.slice(0, 8))).toEqual([
        137, 80, 78, 71, 13, 10, 26, 10,
      ]);
      const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
      // Signature 8 byte, lalu chunk IHDR: panjang (4) + tipe (4).
      expect(view.getUint32(16)).toBe(size);
      expect(view.getUint32(20)).toBe(size);
      expect(png.length).toBeGreaterThan(2048);
    },
  );
});
