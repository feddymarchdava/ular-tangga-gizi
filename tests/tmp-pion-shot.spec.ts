import { test, expect } from "@playwright/test";

// Verifikasi visual sementara: ukuran pion setelah dikecilkan (1 pion & 4 pion
// bertumpuk di petak yang sama). Pakai Wajib Dadu 6 + dadu selalu 6 agar keempat
// bidak keluar dok ke Kotak 1 dan bertumpuk di petak yang sama.
test.use({ reducedMotion: "no-preference" });

test("shot pion: 1 pion lalu 4 pion bertumpuk", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("utg-force-six", "true");
    localStorage.setItem("utg-quiz", "false");
    localStorage.setItem("utg-sfx", "false");
    localStorage.setItem("utg-music", "false");
    Math.random = () => 0.99; // selalu dadu 6
  });
  await page.setViewportSize({ width: 430, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: /Pass N Play/ }).click();
  await page.getByRole("button", { name: "Pilih tema ini" }).click();
  await page.getByRole("button", { name: "Pilih papan ini" }).click();
  await page.getByLabel("Jumlah").selectOption("4");
  await page.getByRole("button", { name: "Mulai bermain" }).click();

  // 1) Giliran pertama: hanya 1 pion di Kotak 1.
  await page.getByRole("button", { name: /Lempar dadu/ }).click();
  await page.waitForTimeout(1600);
  await page.locator("svg.board").screenshot({ path: "test-results/pion-single.png" });
  // 2) Lempar dadu berulang sampai keempat pion berada di petak yang sama.
  const report = () =>
    page.evaluate(() =>
      Array.from(document.querySelectorAll("svg.board g[aria-label*='petak']"))
        .map((g) => g.getAttribute("aria-label") ?? "")
        .map((s) => Number(/petak (\d+)/.exec(s)?.[1] ?? 0)),
    );
  let positions: number[] = [];
  for (let i = 0; i < 20; i++) {
    await page.getByRole("button", { name: /Lempar dadu/ }).click();
    await page.waitForTimeout(1600);
    positions = await report();
    console.log(`klik ${i + 2}:`, JSON.stringify(positions));
    if (positions.length === 4 && new Set(positions).size === 1) break;
  }
  await page.locator("svg.board").screenshot({ path: "test-results/pion-stack4.png" });

  // Ukuran pion relatif terhadap kotak (SVG 1000 unit, 1 kotak = 100 unit).
  const sizes = await page.evaluate(() => {
    return Array.from(document.querySelectorAll("image.board-pawn-img")).map(
      (el) => {
        const box = el.getBoundingClientRect();
        const board = document
          .querySelector("svg.board")!
          .getBoundingClientRect();
        const scale = board.width / 1000; // unit papan → px
        return {
          wUnit: Math.round((box.width / scale) * 10) / 10,
          hUnit: Math.round((box.height / scale) * 10) / 10,
        };
      },
    );
  });
  expect(sizes).toHaveLength(4);
  console.log("pawn sizes (unit papan):", JSON.stringify(sizes));
  // Kotak gambar 76 unit per pion bertumpuk (skala 0.66 pada 4 pion).
  for (const s of sizes) {
    expect(Math.abs(s.wUnit - 76 * 0.66)).toBeLessThan(6);
    expect(Math.abs(s.hUnit - 76 * 0.66)).toBeLessThan(6);
  }
  expect(true).toBe(true);
});
