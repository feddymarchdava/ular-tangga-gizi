import { test, expect } from "@playwright/test";
import bank from "../src/data/questions/gizi-v1.json" with { type: "json" };
test("Bermain sampai petak 100 dan mulai ulang", async ({ page }) => {
  test.setTimeout(90000);
  await page.addInitScript(() => {
    Math.random = () => 0.99;
  });
  await page.goto("/");
  await page.getByRole("button", { name: /Solo/ }).click();
  await page.getByRole("button", { name: "Pilih tema ini" }).click();
  await page.getByRole("button", { name: /Khusus Tangga/ }).click();
  await page.getByRole("button", { name: "Pilih papan ini" }).click();
  await page.getByRole("button", { name: "Mulai bermain" }).click();
  const dice = page.getByRole("button", { name: /Lempar dadu/ });
  const quiz = page.getByRole("dialog", { name: "Kuis gizi" });
  const winner = page.getByRole("dialog", { name: "Pemenang!" });
  for (let turn = 0; turn < 20; turn++) {
    await dice.click();
    await expect(dice).toBeDisabled();
    // Tunggu sampai giliran usai (dadu aktif), kuis terbuka, atau menang.
    await page.waitForFunction(() => {
      const open = Array.from(document.querySelectorAll("dialog[open]"));
      if (
        open.some((d) =>
          ["Kuis gizi", "Pemenang!"].includes(d.getAttribute("aria-label") ?? ""),
        )
      )
        return true;
      const button = document.querySelector('button[aria-label="Lempar dadu"]');
      return !!button && !(button as HTMLButtonElement).disabled;
    });
    if (await winner.count()) break;
    // Kuis hanya muncul di pangkal tangga / kepala ular.
    if (await quiz.count()) {
      const title = await quiz.getByRole("heading", { level: 3 }).innerText();
      const q = bank.questions.find((v) => v.question === title)!;
      await page.keyboard.press(String(q.correctIndex + 1));
      await page.getByRole("button", { name: "Lanjutkan" }).click();
      // Tunggu hasil kuis + animasi naik/turun benar-benar selesai.
      await page.waitForFunction(() => {
        if (document.querySelector('dialog[open][aria-label="Pemenang!"]'))
          return true;
        if (document.querySelector('dialog[open][aria-label="Kuis gizi"]'))
          return false;
        const button = document.querySelector('button[aria-label="Lempar dadu"]');
        return !!button && !(button as HTMLButtonElement).disabled;
      });
    }
  }
  await expect(winner).toContainText("Pemain 1 menang!");
  await page.getByRole("button", { name: "Main lagi" }).click();
  await expect(page.getByRole("button", { name: /Lempar dadu/ })).toBeEnabled();
});
test("Bot bermain otomatis dan mengembalikan giliran", async ({ page }) => {
  // Dadu 3 membuat pemain dan Bot sama-sama mendarat di pangkal tangga petak 4.
  await page.addInitScript(() => {
    Math.random = () => 0.4;
  });
  await page.goto("/");
  await page.getByRole("button", { name: /Lawan Komputer/ }).click();
  await page.getByRole("button", { name: "Pilih tema ini" }).click();
  await page.getByRole("button", { name: "Pilih papan ini" }).click();
  await page.getByRole("button", { name: "Mulai bermain" }).click();
  await page.getByRole("button", { name: /Lempar dadu/ }).click();
  await page.getByRole("dialog", { name: "Kuis gizi" }).waitFor();
  await page.keyboard.press("2");
  await page.getByRole("button", { name: "Lanjutkan" }).click();
  // Giliran Bot tidak membuka modal kuis; hanya notifikasi singkat.
  const notice = page.locator(".banner-bot");
  await notice.waitFor();
  await expect(notice).toContainText("Robot 1");
  await expect(page.getByRole("button", { name: /Lempar dadu/ })).toBeEnabled({
    timeout: 15000,
  });
});
