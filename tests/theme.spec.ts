import { test, expect, type Page } from "@playwright/test";

const themes = [
  { name: "Hutan Tropis", icon: "🚩", particle: "leaves" },
  { name: "Dunia Bawah Laut", icon: "🐚", particle: "bubbles" },
  { name: "Petualangan Galaksi", icon: "⭐", particle: "stars" },
  { name: "Dapur & Piknik Gizi", icon: "🧺", particle: "none" },
  { name: "Kerajaan Salju", icon: "🏰", particle: "snow" },
  { name: "Peta Harta Karun", icon: "💰", particle: "coins" },
];

async function startGame(page: Page, themeName: string) {
  await page.goto("/");
  await page.getByRole("button", { name: /Solo/ }).click();
  await page.getByRole("button", { name: themeName, exact: true }).click();
  await page.getByRole("button", { name: "Pilih tema ini" }).click();
  await page.getByRole("button", { name: "Pilih papan ini" }).click();
  await page.getByRole("button", { name: "Mulai bermain" }).click();
}

test("pemilih tema menampilkan latar, bingkai, ubin, tangga, dan ular per tema", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: /Solo/ }).click();
  for (const theme of themes) {
    const button = page.getByRole("button", { name: theme.name, exact: true });
    await expect(button).toBeVisible();
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    const preview = page.locator(".board-picker-preview");
    // latar halaman tema ikut tampil sebagai latar pratinjau
    await expect(preview).toHaveCSS("background-image", /gradient/);
    // tangga dan ular tergambar di pratinjau
    expect(await preview.locator("image").count()).toBeGreaterThan(0);
    expect(await preview.locator("g").count()).toBeGreaterThan(0);
  }
});

for (const theme of themes) {
  test(`tema ${theme.name} mengubah atmosfer dan ikon petak 100`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 390, height: 844 });
    await startGame(page, theme.name);

    await expect(page.getByRole("img", { name: /100 petak/ })).toBeVisible();
    // ikon petak 100 sesuai tema
    await expect(page.locator("svg.board")).toContainText(theme.icon);
    // latar halaman menerapkan gradasi tema
    await expect(page.locator("main.play")).toHaveCSS(
      "background-image",
      /gradient/,
    );
    // dekorasi atmosferik selalu hadir
    await expect(page.locator(".theme-deco")).toHaveCount(1);

    if (theme.particle === "none") {
      await expect(page.locator(".particles")).toHaveCount(0);
    } else {
      await expect(page.locator(".particles")).toHaveCount(1);
      expect(await page.locator(".particles span").count()).toBeGreaterThan(0);
    }

    // tidak ada luapan horizontal pada layar sempit
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBe(true);
  });
}

test("partikel latar nonaktif saat Reduced Motion aktif", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await startGame(page, "Kerajaan Salju");
  await expect(page.locator(".particles")).toHaveCount(0);
  await expect(page.locator(".theme-deco")).toHaveCount(1);
});