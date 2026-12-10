import { test, expect } from "@playwright/test";

test("screenshot modal preview install", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: /INSTALL APLIKASI/ }).click();
  const dialog = page.getByRole("dialog", { name: "Versi Uji Coba (Preview)" });
  await expect(dialog).toBeVisible();
  const ok = dialog.getByRole("button", { name: "Mengerti" });
  console.log("btn color:", await ok.evaluate((el) => getComputedStyle(el).color));
  console.log("btn bg:", await ok.evaluate((el) => getComputedStyle(el).backgroundImage));
  console.log(
    "badge bg:",
    await dialog
      .locator(".gh-preview-badge")
      .evaluate((el) => getComputedStyle(el).backgroundColor),
  );
  await dialog.screenshot({ path: "test-results/install-preview.png" });
});
