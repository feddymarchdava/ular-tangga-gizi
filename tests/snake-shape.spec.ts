import { test, expect } from "@playwright/test";

// Ular berute sangat panjang (mis. 99 → 2) tidak boleh ikut melebar/gemuk.
// Kepala dan badan digambar terpisah: kepala memakai skala memanjang terbatas,
// badan direntang ulang sampai ekor tepat di kotak tujuan.
test("ular panjang dipecah jadi kepala + badan dengan clipPath valid", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: /Solo/ }).click();
  await page.getByRole("button", { name: "Pilih tema ini" }).click();
  await page.getByRole("button", { name: "Papan 7", exact: true }).click();
  await page.getByRole("button", { name: "Pilih papan ini" }).click();
  await page.getByRole("button", { name: "Mulai bermain" }).click();
  await expect(page.locator("svg.board")).toBeVisible();

  const info = await page.locator("svg.board").evaluate((svg) => {
    const ids = new Set(Array.from(svg.querySelectorAll("clipPath")).map((c) => c.id));
    const refs = Array.from(svg.querySelectorAll("[clip-path]")).map(
      (el) => el.getAttribute("clip-path") ?? "",
    );
    const missing = refs
      .map((ref) => ref.replace(/^url\(#|\)$/g, ""))
      .filter((id) => !ids.has(id));
    const longest = svg.querySelector('path[id="snake-99"]')?.parentElement;
    return {
      refs: refs.length,
      missing,
      // 99 → 2 adalah rute terpanjang di papan ini
      longestPieces: longest ? longest.querySelectorAll("image").length : -1,
      longestPath: svg.querySelector('path[id="snake-99"]')?.getAttribute("d") ?? "",
    };
  });

  expect(info.missing).toEqual([]);
  expect(info.refs).toBeGreaterThan(0);
  expect(info.longestPieces).toBe(2);
  // path tetap menghubungkan kotak 99 (150, 50) ke kotak 2 (150, 950)
  expect(info.longestPath.startsWith("M150.0 50.0")).toBe(true);
  expect(info.longestPath.endsWith("150.0 950.0")).toBe(true);
});
