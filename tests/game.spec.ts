import { test, expect } from "@playwright/test";
for (const width of [320, 360, 768, 1280]) {
  test("Alur solo dan jeda pada " + width + " px", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 800 });
    // Dadu 3 dari petak 1 mendarat di pangkal tangga petak 4 → kuis muncul.
    await page.addInitScript(() => {
      Math.random = () => 0.4;
    });
    await page.goto("/");
    await page.getByRole("button", { name: /Solo/ }).click();
    await page.getByRole("button", { name: "Pilih tema ini" }).click();
    await page.getByRole("button", { name: "Pilih papan ini" }).click();
    await page.getByRole("button", { name: "Mulai bermain" }).click();
    await expect(page.getByRole("img", { name: /100 petak/ })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.getByRole("button", { name: /Lempar dadu/ }).click();
    await page.getByRole("dialog", { name: "Kuis gizi" }).waitFor();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Menu jeda" })).toBeVisible();
    await expect(page.getByText("Kurangi gerakan")).toHaveCount(0);
    await expect(page.getByLabel("Kecepatan gerak")).toHaveValue("slow");
    await page.getByRole("button", { name: "Lanjut", exact: true }).click();
    await page.keyboard.press("1");
    await expect(
      page.getByRole("dialog", { name: "Pembahasan" }),
    ).toBeVisible();
    await expect(
      page.getByRole("dialog", { name: "Pembahasan" }).locator("a"),
    ).toHaveCount(0);
    await expect(
      page.getByRole("dialog", { name: "Pembahasan" }),
    ).not.toContainText("Mundur ke petak");
    await page.getByRole("button", { name: "Lanjutkan" }).click();
    await expect(
      page.getByRole("button", { name: /Lempar dadu/ }),
    ).toBeEnabled();
    expect(errors).toEqual([]);
  });
}
test("Empat pemain, peta dan pion unik", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Pass N Play/ }).click();
  await page.getByRole("button", { name: "Pilih tema ini" }).click();
  await page.getByRole("button", { name: "Papan 7", exact: true }).click();
  await page.getByRole("button", { name: /Khusus Ular/ }).click();
  await page.getByRole("button", { name: "Pilih papan ini" }).click();
  await page.getByLabel("Jumlah").selectOption("4");
  await page.getByLabel("Nama pemain 4").fill("Ayu");
  await page.getByLabel("Pion pemain 1").click();
  await page.getByRole("option", { name: "Hijau" }).click();
  await expect(page.getByLabel("Pion pemain 3")).toHaveAttribute(
    "data-value",
    "0",
  );
  await page.getByRole("button", { name: "Mulai bermain" }).click();
  await expect(page.getByRole("img", { name: /Khusus Ular/ })).toBeVisible();
});
test("Beranda tanpa tombol panduan dan menu pengaturan kustomisasi", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Aturan", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Info Gizi", exact: true }),
  ).toHaveCount(0);

  await page.getByRole("button", { name: "Pengaturan", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAccessibleName("Pengaturan");

  await dialog.getByRole("button", { name: "Efek suara" }).click();
  await expect(
    dialog.getByRole("button", { name: "Efek suara" }),
  ).toHaveAttribute("aria-pressed", "false");
  await dialog.getByRole("button", { name: "Musik" }).click();
  await expect(dialog.getByRole("button", { name: "Musik" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );

  await dialog.getByRole("button", { name: "Kustomisasi" }).click();
  await expect(dialog).toHaveAccessibleName("Kustomisasi");
  await dialog.getByRole("button", { name: /Cepat/ }).click();
  await expect(dialog.getByRole("button", { name: /Cepat/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await dialog.getByRole("switch", { name: "Wajib Dadu 6" }).click();
  await expect(
    dialog.getByRole("switch", { name: "Wajib Dadu 6" }),
  ).toHaveAttribute("aria-checked", "true");

  await dialog.getByRole("radio", { name: "Ya" }).click();
  await expect(dialog.getByRole("radio", { name: "Ya" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(dialog.getByRole("radiogroup", { name: "Tema Papan" })).toHaveCount(
    0,
  );

  await dialog.getByRole("button", { name: "Kembali" }).click();
  await dialog.getByRole("button", { name: "Suara", exact: true }).click();
  await expect(dialog).toHaveAccessibleName("Pengaturan Suara");
  await dialog.getByRole("slider", { name: "Volume musik latar" }).fill("35");
  await expect(dialog.getByText("35%")).toBeVisible();
  await dialog.getByRole("slider", { name: "Volume efek suara" }).fill("60");
  await expect(dialog.getByText("60%")).toBeVisible();
  await dialog.getByRole("button", { name: "Kembali" }).click();

  await dialog.getByRole("button", { name: "Aturan", exact: true }).click();
  await expect(dialog).toHaveAccessibleName("Aturan Bermain");
  await expect(dialog.getByText(/Wajib Dadu 6 aktif/)).toBeVisible();
  await expect(dialog.getByText(/Info Gizi/)).toHaveCount(0);
  await dialog.getByRole("button", { name: "Kembali" }).click();
  await dialog.getByRole("button", { name: "Tutup" }).click();

  await page.getByRole("button", { name: /Solo/ }).click();
  await page.getByRole("button", { name: "Dunia Bawah Laut" }).click();
  await expect(page.getByRole("button", { name: "Dunia Bawah Laut" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Pilih tema ini" }).click();
  await page.getByRole("button", { name: "Pilih papan ini" }).click();
  await expect(page.getByRole("checkbox", { name: /Wajib dadu 6 untuk mulai jalan/ })).toBeChecked();
  await page.getByRole("checkbox", { name: /Pertanyaan kuis di tangga, ular & Kotak Misteri/ }).uncheck();
  await page.getByRole("button", { name: "Mulai bermain" }).click();
  await expect(page.getByLabel("Bidak menunggu dadu 6")).toBeVisible();
  await expect(page.getByText("Pemain 1")).toBeVisible();
  await expect(page.getByText("Aktivitas")).toHaveCount(0);
  await expect(page.getByText("Klasik")).toHaveCount(0);
  await expect(page.getByText("Lempar dadu")).toHaveCount(0);
  await page.getByRole("button", { name: /Lempar dadu/ }).click();
  await page.waitForTimeout(800);
  await expect(page.getByRole("dialog", { name: "Kuis gizi" })).toHaveCount(0);

  // Speaker button on HUD syncs SFX and music state across menu & game
  await page.getByRole("button", { name: "Suara permainan" }).click();
  await expect(
    page.getByRole("button", { name: "Suara permainan" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Suara permainan" }).click();
  await expect(
    page.getByRole("button", { name: "Suara permainan" }),
  ).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Jeda" }).click();
  const pauseDialog = page.getByRole("dialog", { name: "Menu jeda" });
  await expect(
    pauseDialog.getByRole("checkbox", { name: "Efek suara (SFX)" }),
  ).not.toBeChecked();
  await expect(
    pauseDialog.getByRole("checkbox", { name: "Musik latar" }),
  ).not.toBeChecked();
});

test("Dadu 3D berputar lalu menampilkan hasil lemparan", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => { Math.random = () => 0.75; });
  await page.goto("/");
  await page.getByRole("button", { name: /Solo/ }).click();
  await page.getByRole("button", { name: "Pilih tema ini" }).click();
  await page.getByRole("button", { name: "Pilih papan ini" }).click();
  await page.getByRole("button", { name: "Mulai bermain" }).click();
  const cube = page.locator(".die-cube");
  await page.getByRole("button", { name: "Lempar dadu" }).click();
  await expect(cube).toHaveCSS("animation-name", "tumble");
  await expect(cube).toHaveCSS("animation-name", "none");
  const frontPips = await cube.evaluate(node => {
    const rotation = new DOMMatrix(getComputedStyle(node).transform);
    const front = Array.from(node.children).find(face =>
      rotation.multiply(new DOMMatrix(getComputedStyle(face).transform)).m33 > 0.99
    );
    return front?.querySelectorAll(".pip").length;
  });
  expect(frontPips).toBe(5);
});

test("Aset ular tampil di pratinjau dan mengikuti jalur papan", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: /Solo/ }).click();
  await page.getByRole("button", { name: "Pilih tema ini" }).click();
  const preview = page.locator(".board-picker-preview svg");
  const sources = await preview.locator("image").evaluateAll(nodes =>
    nodes.map(node => node.getAttribute("href"))
  );
  expect(sources.length).toBeGreaterThan(1);
  await page.getByRole("button", { name: "Pilih papan ini" }).click();
  await page.getByRole("button", { name: "Mulai bermain" }).click();
  const board = page.locator("svg.board");
  const rendered = await board.locator("image").evaluateAll(async nodes => Promise.all(
    nodes.map(async node => {
      const src = node.getAttribute("href")!;
      const image = new Image();
      image.src = src;
      await image.decode();
      return src;
    })
  ));
  expect(rendered).toEqual(sources);
  await board.screenshot({ path: testInfo.outputPath("papan-ular.png") });
});
