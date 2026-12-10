import { test, expect } from "@playwright/test";

test("Tombol INSTALL APLIKASI menampilkan pemberitahuan versi preview", async ({
  page,
}) => {
  await page.goto("/");

  const button = page.getByRole("button", { name: /INSTALL APLIKASI/ });
  await expect(button).toBeVisible();
  await button.click();

  const dialog = page.getByRole("dialog", { name: "Versi Uji Coba (Preview)" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(
    "Fitur unduh dan pasang aplikasi ke perangkat belum tersedia pada versi saat ini. Silakan perbarui ke versi penuh untuk mengakses fitur Install Aplikasi (Mode Offline).",
  );
  await expect(dialog).toContainText("Status: Versi Preview");
  // Mode preview: panduan/dialog install browser tidak boleh muncul.
  await expect(
    page.getByRole("dialog", { name: "Install Ular Tangga Gizi" }),
  ).toHaveCount(0);

  await dialog.getByRole("button", { name: "Mengerti" }).click();
  await expect(dialog).toHaveCount(0);

  // Permainan tetap bisa dimulai normal setelah modal ditutup.
  await page.getByRole("button", { name: /Solo/ }).click();
  await page.getByRole("button", { name: "Pilih tema ini" }).click();
  await page.getByRole("button", { name: "Pilih papan ini" }).click();
  await page.getByRole("button", { name: "Mulai bermain" }).click();
  await expect(page.getByRole("button", { name: /Lempar dadu/ })).toBeVisible();
});
