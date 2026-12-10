import { defineConfig } from "vitest/config";
import tailwind from "@tailwindcss/vite";
import { writePwaIcons } from "./build/pwaIcons";

/** Berkas di `public/` yang ikut disimpan Service Worker untuk mode offline. */
const PUBLIC_ASSETS = [
  "manifest.webmanifest",
  "icons/favicon.ico",
  "icons/favicon-16x16.png",
  "icons/favicon-32x32.png",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
];

let publicDir = "";

/** Buat ikon tanpa menggagalkan dev server / build bila penulisan berkas bermasalah. */
async function ensureIcons(): Promise<void> {
  try {
    await writePwaIcons(publicDir);
  } catch (error) {
    console.warn("[gizi-pwa-icons] gagal membuat ikon PWA:", error);
  }
}

export default defineConfig({
  plugins: [
    tailwind(),
    {
      // Ikon resmi ada di `public/icons/`; generator hanya mengisi berkas yang
      // belum tersedia sehingga ikon baru tidak pernah ditimpa saat build.
      name: "gizi-pwa-icons",
      configResolved(config) {
        publicDir = config.publicDir;
      },
      buildStart: ensureIcons,
      configureServer: ensureIcons,
    },
    {
      name: "game-offline-assets",
      apply: "build",
      generateBundle: {
        order: "post",
        async handler(_, bundle) {
          const files = [...new Set([
            "index.html",
            "precache.js",
            ...PUBLIC_ASSETS,
            ...Object.keys(bundle),
          ])].sort();
          const index = bundle["index.html"];
          const versionInput = JSON.stringify(files) + (index?.type === "asset" ? index.source : "");
          const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(versionInput));
          const version = Array.from(new Uint8Array(digest).slice(0, 8), (byte) =>
            byte.toString(16).padStart(2, "0"),
          ).join("");

          this.emitFile({
            type: "asset",
            fileName: "precache.js",
            source: `const PRECACHE_VERSION = ${JSON.stringify(version)};\nconst PRECACHE_FILES = ${JSON.stringify(files)};\n`,
          });
        },
      },
    },
  ],
  test: { include: ["src/**/*.test.ts"] },
});

