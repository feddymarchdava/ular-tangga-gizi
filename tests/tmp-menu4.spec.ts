import { test, expect } from "@playwright/test";

for (const size of [
  { width: 360, height: 640 },
  { width: 360, height: 400 },
  { width: 320, height: 640 },
]) {
  test(`menu dropdown pemain terakhir tidak terpotong @ ${size.width}x${size.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.goto("/");
    await page.getByRole("button", { name: /Pass N Play/ }).click();
    await page.getByRole("button", { name: "Pilih tema ini" }).click();
    await page.getByRole("button", { name: "Pilih papan ini" }).click();
    await page.getByLabel("Jumlah").selectOption("4");
    const trigger = page.getByLabel("Pion pemain 4");
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    const menu = page.locator(".pawn-select-menu");
    await expect(menu).toBeVisible();
    const body = page.locator("dialog[open] .dialog-body");
    const mb = (await body.boundingBox())!;
    const nb = (await menu.boundingBox())!;
    console.log(size, {
      up: await menu.evaluate((el) => el.classList.contains("up")),
      top: nb.y,
      bottom: nb.y + nb.height,
      bodyTop: mb.y,
      bodyBottom: mb.y + mb.height,
    });
    await page.screenshot({
      path: `test-results/menu4-${size.width}x${size.height}.png`,
    });
    expect(nb.y).toBeGreaterThanOrEqual(mb.y - 0.5);
    expect(nb.y + nb.height).toBeLessThanOrEqual(mb.y + mb.height + 0.5);
    expect(nb.x + nb.width).toBeLessThanOrEqual(mb.x + mb.width + 0.5);
  });
}
