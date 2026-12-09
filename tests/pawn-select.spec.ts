import { test, expect } from "@playwright/test";

// Dropdown pemilih bidak (pion) kustom di modal pengaturan pemain.
test("dropdown pion tampil dengan ikon warna & label utuh di 360px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: /Pass N Play/ }).click();
  await page.getByRole("button", { name: "Pilih tema ini" }).click();
  await page.getByRole("button", { name: "Pilih papan ini" }).click();

  const modal = page.locator("dialog[open] .dialog-body");
  const trigger = page.getByLabel("Pion pemain 1");
  await expect(trigger).toHaveAttribute("data-value", "0");
  await expect(trigger.locator("img")).toHaveCount(1);
  await expect(page.locator(".pawn-select-label").first()).toHaveText("Biru");

  await trigger.click();
  const menu = page.locator(".pawn-select-menu");
  await expect(menu).toBeVisible();
  // Empat opsi warna pion: ikon pion kini PNG (<img>) + 1 ikon centang SVG
  // yang hanya muncul di opsi terpilih.
  const options = menu.getByRole("option");
  await expect(options).toHaveCount(4);
  await expect(options).toHaveText(["Biru", "Merah", "Hijau", "Kuning"]);
  for (let i = 0; i < 4; i++) {
    await expect(options.nth(i).locator("img")).toHaveCount(1);
    await expect(options.nth(i).locator("img")).toHaveAttribute("src", /pion-/);
    await expect(options.nth(i).locator("svg")).toHaveCount(i === 0 ? 1 : 0);
  }
  await expect(menu.locator(".pawn-select-check")).toHaveCount(1);
  await expect(menu.getByRole("option", { name: "Biru" })).toHaveAttribute(
    "aria-selected",
    "true",
  );

  // Menu tidak boleh melewati batas kanan modal / viewport.
  const mb = (await modal.boundingBox())!;
  const nb = (await menu.boundingBox())!;
  expect(nb.x).toBeGreaterThanOrEqual(mb.x);
  expect(nb.x + nb.width).toBeLessThanOrEqual(mb.x + mb.width + 0.5);
  expect(nb.x + nb.width).toBeLessThanOrEqual(360);

  // Label warna terpilih tidak terpotong.
  const label = page.locator(".pawn-select-label").first();
  const overflow = await label.evaluate(
    (el) => el.scrollWidth - el.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
  expect(parseFloat(await label.evaluate((el) => getComputedStyle(el).fontSize)))
    .toBeGreaterThanOrEqual(13);

  // Memilih opsi menutup menu dan memperbarui label.
  await menu.getByRole("option", { name: "Kuning" }).click();
  await expect(menu).toHaveCount(0);
  await expect(trigger).toHaveAttribute("data-value", "3");
  await expect(page.locator(".pawn-select-label").first()).toHaveText("Kuning");

  // Klik di luar menutup menu.
  await trigger.click();
  await expect(menu).toBeVisible();
  await page.locator("dialog[open] h2").first().click();
  await expect(menu).toHaveCount(0);

  // Escape hanya menutup menu, modal pengaturan tetap terbuka.
  await trigger.click();
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(page.locator("dialog[open]")).toHaveCount(1);
});

test("menu dropdown pemain terakhir tetap di dalam modal (layar pendek)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 480 });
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
  const body = (await page.locator("dialog[open] .dialog-body").boundingBox())!;
  const nb = (await menu.boundingBox())!;
  expect(nb.y).toBeGreaterThanOrEqual(body.y - 0.5);
  expect(nb.y + nb.height).toBeLessThanOrEqual(body.y + body.height + 0.5);
  expect(nb.x + nb.width).toBeLessThanOrEqual(body.x + body.width + 0.5);
});
