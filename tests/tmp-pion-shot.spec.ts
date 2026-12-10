import { test, expect } from "@playwright/test";

// Verifikasi visual sementara: ukuran pion setelah dikecilkan (1 pion & 4 pion
// bertumpuk di petak yang sama). Tiap pemain melempar 6 untuk keluar dok ke
// Kotak 1, lalu 1 untuk maju ke Kotak 2 dan menyerahkan giliran.
test.use({ reducedMotion: "no-preference" });

test("shot pion: 1 pion lalu 4 pion bertumpuk", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("utg-force-six", "true");
    localStorage.setItem("utg-quiz", "false");
    localStorage.setItem("utg-sfx", "false");
    localStorage.setItem("utg-music", "false");
  });
  await page.setViewportSize({ width: 430, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: /Pass N Play/ }).click();
  await page.getByRole("button", { name: "Pilih tema ini" }).click();
  await page.getByRole("button", { name: "Pilih papan ini" }).click();
  await page.getByLabel("Jumlah").selectOption("4");
  await page.getByRole("button", { name: "Mulai bermain" }).click();

  const dice = page.getByRole("button", { name: /Lempar dadu/ });
  const board = page.locator("svg.board");
  for (let i = 0; i < 8; i++) {
    await page.evaluate((die) => { Math.random = () => (die - 0.5) / 6; }, i % 2 === 0 ? 6 : 1);
    await dice.click();
    await expect(dice).toBeEnabled();
    if (i === 0) {
      await expect(board.locator('g[aria-label$="petak 1"]')).toHaveCount(1);
      await board.screenshot({ path: "test-results/pion-single.png" });
    }
  }
  await expect(board.locator('g[aria-label$="petak 2"]')).toHaveCount(4);
  await board.screenshot({ path: "test-results/pion-stack4.png" });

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
