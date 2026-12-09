import { test, expect, type Page } from "@playwright/test";

// Aturan "Wajib Dadu 6": bidak keluar dari dok → Kotak 1 dengan animasi geser.
test.use({ reducedMotion: "no-preference" });

declare global {
  interface Window {
    __sfx?: { buffer: number; osc: number };
  }
}

/** Hitung pemakaian Web Audio (buffer noise & oscillator) untuk verifikasi SFX. */
async function countAudio(page: Page) {
  await page.addInitScript(() => {
    window.__sfx = { buffer: 0, osc: 0 };
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    class Counting extends AudioCtx {
      createBufferSource() {
        window.__sfx!.buffer++;
        return super.createBufferSource();
      }
      createOscillator() {
        window.__sfx!.osc++;
        return super.createOscillator();
      }
    }
    window.AudioContext = Counting as unknown as typeof AudioContext;
  });
}

async function startSolo(page: Page, opts: { forceSix?: boolean; sfx?: boolean }) {
  await page.addInitScript(
    ({ forceSix, sfx }) => {
      localStorage.setItem("utg-force-six", String(forceSix));
      localStorage.setItem("utg-sfx", String(sfx));
      localStorage.setItem("utg-music", "false");
      Math.random = () => 0.99; // selalu dadu 6
    },
    { forceSix: opts.forceSix ?? true, sfx: opts.sfx ?? true },
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: /Solo/ }).click();
  await page.getByRole("button", { name: "Pilih tema ini" }).click();
  await page.getByRole("button", { name: "Pilih papan ini" }).click();
  await page.getByRole("button", { name: "Mulai bermain" }).click();
}

/** Rekam posisi bidak tiap frame (koordinat papan 0–1000) selama durasi ms. */
async function samplePawn(page: Page, ms: number) {
  return page.evaluate((duration) => {
    return new Promise<{ t: number; x: number; y: number }[]>((resolve) => {
      const find = () =>
        Array.from(document.querySelectorAll("g")).find((g) =>
          /petak 1$/.test(g.getAttribute("aria-label") ?? ""),
        );
      const started = performance.now();
      const wait = () => {
        const el = find();
        if (!el) {
          if (performance.now() - started > 6000) return resolve([]);
          return requestAnimationFrame(wait);
        }
        const out: { t: number; x: number; y: number }[] = [];
        const t0 = performance.now();
        const tick = () => {
          const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(
            el.style.transform || "",
          );
          if (m) out.push({ t: performance.now() - t0, x: +m[1], y: +m[2] });
          if (performance.now() - t0 < duration) requestAnimationFrame(tick);
          else resolve(out);
        };
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(wait);
    });
  }, ms);
}

test("bidak meluncur dari dok ke Kotak 1 tanpa teleport", async ({ page }) => {
  await countAudio(page);
  await startSolo(page, { forceSix: true, sfx: true });

  const dock = page.locator(".pawn-dock");
  await expect(dock).toBeVisible();
  // Dok selalu menampilkan 4 slot; hanya slot pemain yang belum jalan terisi.
  await expect(dock.locator(".dock-slot")).toHaveCount(4);
  await expect(dock.locator(".dock-slot.filled")).toHaveCount(1);
  // Bidak di dok kini memakai gambar PNG transparan, bukan SVG lama.
  await expect(dock.locator("img.pawn-img.dock-pawn")).toHaveCount(1);
  await expect(dock.locator("img.dock-pawn")).toHaveAttribute("src", /pion-/);

  const before = await page.evaluate(() => window.__sfx!.buffer);
  await page.getByRole("button", { name: /Lempar dadu/ }).click();
  const samples = await samplePawn(page, 800);
  expect(samples.length).toBeGreaterThan(10);

  // 1) Mulai dari bawah papan (titik slot dok), bukan langsung di Kotak 1.
  expect(samples[0].y).toBeGreaterThan(1000);
  // 2) Ada frame antara dok dan Kotak 1 → geseran mulus, bukan teleport.
  expect(samples.filter((s) => s.x > 60 && s.x < 390).length).toBeGreaterThan(2);
  // 3) Mendarat di tengah Kotak 1: center(1) = { x: 50, y: 950 } + dy 7.
  const landing = samples.find((s) => s.x < 52)!;
  expect(Math.abs(landing.x - 50)).toBeLessThan(3);
  expect(Math.abs(landing.y - 957)).toBeLessThan(15);
  // 4) Durasi geser ±350–450ms sesuai spesifikasi.
  const glideMs = landing.t - samples[0].t;
  expect(glideMs).toBeGreaterThan(300);
  expect(glideMs).toBeLessThan(520);
  // 5) Slot dok kosong setelah bidak keluar.
  await expect(dock.locator(".dock-slot.filled")).toHaveCount(0);
  // 6) Bidak di papan memakai gambar PNG (<image>) yang terpusat (object-contain
  //    via preserveAspectRatio="meet"), tidak menangkap klik, dan tetap tegak
  //    (transform gerak tanpa rotasi).
  const boardPawn = await page.evaluate(() => {
    const img = document.querySelector("svg.board image.board-pawn-img");
    if (!img) return null;
    return {
      href: img.getAttribute("href") ?? "",
      preserve: img.getAttribute("preserveAspectRatio") ?? "",
      transform: (img.parentElement as SVGGElement | null)?.style.transform ?? "",
      pointerEvents: getComputedStyle(img).pointerEvents,
    };
  });
  expect(boardPawn).not.toBeNull();
  expect(boardPawn!.href).toMatch(/pion-/);
  expect(boardPawn!.preserve).toBe("xMidYMid meet");
  expect(boardPawn!.pointerEvents).toBe("none");
  expect(boardPawn!.transform).toMatch(/^translate\(/);
  expect(boardPawn!.transform).not.toContain("rotate");
  // 7) SFX geser berbunyi (buffer noise ditambahkan) dan ikut volume aktif.
  expect(await page.evaluate(() => window.__sfx!.buffer)).toBeGreaterThan(before);
});

test("SFX geser dok senyap saat Mute aktif", async ({ page }) => {
  await countAudio(page);
  await startSolo(page, { forceSix: true, sfx: false });
  await page.getByRole("button", { name: /Lempar dadu/ }).click();
  await page.waitForTimeout(1600);
  const counts = await page.evaluate(() => window.__sfx!);
  expect(counts.buffer).toBe(0);
  expect(counts.osc).toBe(0);
});
