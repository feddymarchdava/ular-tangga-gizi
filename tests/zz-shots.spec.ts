import { test } from "@playwright/test";

const themes = [
  "Hutan Tropis",
  "Dunia Bawah Laut",
  "Petualangan Galaksi",
  "Dapur & Piknik Gizi",
  "Kerajaan Salju",
  "Peta Harta Karun",
];

for (const [i, name] of themes.entries()) {
  test(`shot ${name}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: /Solo/ }).click();
    await page.getByRole("button", { name, exact: true }).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `test-results/theme-${i}-picker.png` });
    await page.getByRole("button", { name: "Pilih tema ini" }).click();
    await page.getByRole("button", { name: "Pilih papan ini" }).click();
    await page.getByRole("button", { name: "Mulai bermain" }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: `test-results/theme-${i}-play.png` });
  });
}
