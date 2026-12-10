import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

/**
 * Ikon resmi Ular Tangga Gizi tersimpan sebagai berkas statis di
 * `public/icons/` dan dipakai oleh `<link>` di `index.html` serta
 * `manifest.webmanifest`.
 */
const ICONS = [
  { file: "icon-192.png", size: 192 },
  { file: "icon-512.png", size: 512 },
] as const;

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

/** Berkas di `public/` dibaca langsung dari repositori, bukan hasil generator. */
const publicFile = (path: string) => new URL(`../public/${path}`, import.meta.url);

describe("ikon PWA", () => {
  it.each(ICONS)(
    "menyediakan $file berukuran $size x $size yang valid",
    async ({ file, size }) => {
      const png = await readFile(publicFile(`icons/${file}`));
      expect(Array.from(png.slice(0, 8))).toEqual(PNG_SIGNATURE);
      const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
      // Signature 8 byte, lalu chunk IHDR: panjang (4) + tipe (4).
      expect(view.getUint32(16)).toBe(size);
      expect(view.getUint32(20)).toBe(size);
      expect(png.length).toBeGreaterThan(2048);
    },
  );

  it("manifest memakai /icons/icon-192.png dan /icons/icon-512.png", async () => {
    const raw = await readFile(publicFile("manifest.webmanifest"), "utf8");
    const manifest = JSON.parse(raw) as {
      icons: { src: string; sizes: string }[];
    };
    const sources = manifest.icons.map((icon) => icon.src);
    expect(sources).toContain("/icons/icon-192.png");
    expect(sources).toContain("/icons/icon-512.png");
    // Ikon lama `gizi-*.png` sudah tidak dipakai lagi.
    expect(sources.some((src) => src.includes("gizi-"))).toBe(false);
  });

  it("index.html menautkan favicon dan apple-touch-icon baru", async () => {
    const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
    for (const file of [
      "icons/favicon.ico",
      "icons/favicon-16x16.png",
      "icons/favicon-32x32.png",
      "icons/apple-touch-icon.png",
    ]) {
      expect(html).toContain(`%BASE_URL%${file}`);
    }
    expect(html).toContain('<link rel="apple-touch-icon"');
    expect(html).not.toContain("gizi-192.png");
  });
});
