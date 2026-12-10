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
  const pawn = page.locator('svg.board g[aria-label^="Pemain 1, pion"]');
  let triedOvershoot = false;
  for (let turn = 0; turn < 20; turn++) {
    const pos = Number((await pawn.getAttribute("aria-label"))?.match(/petak (\d+)$/)?.[1]);
    const overshoot = pos === 96 && !triedOvershoot;
    const roll = pos === 94 ? 2 : pos === 96 && triedOvershoot ? 4 : 6;
    await page.evaluate((die) => { Math.random = () => (die - 0.5) / 6; }, roll);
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
    if (turn === 0) {
      await expect(page.getByRole("status")).toHaveText("Dapat 6! Lempar dadu lagi!");
    }
    if (overshoot) {
      await expect(pawn).toHaveAttribute("aria-label", /petak 96$/);
      const notice = page.getByText(/Butuh angka tepat 4/);
      await expect(notice).toHaveCSS("opacity", "1");
      triedOvershoot = true;
    }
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
  expect(triedOvershoot).toBe(true);
  await expect(winner).toContainText("Pemain 1 menang!");
  await page.getByRole("button", { name: "Main lagi" }).click();
  await expect(page.getByRole("button", { name: /Lempar dadu/ })).toBeEnabled();
});
test("Bot mendapat lemparan bonus setelah keluar dari dok dan setelah angka 6 berikutnya", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("utg-force-six", "true");
    localStorage.setItem("utg-sfx", "false");
    localStorage.setItem("utg-music", "false");
  });
  await page.goto("/");
  await page.getByRole("button", { name: /Lawan Komputer/ }).click();
  await page.getByRole("button", { name: "Pilih tema ini" }).click();
  await page.getByRole("button", { name: "Pilih papan ini" }).click();
  await page.getByRole("button", { name: "Mulai bermain" }).click();
  await page.evaluate(() => {
    const rolls = [1, 6, 6, 3];
    Math.random = () => ((rolls.shift() ?? 1) - 0.5) / 6;
  });

  const dice = page.getByRole("button", { name: "Lempar dadu" });
  const botPawn = page.locator('svg.board g[aria-label^="Robot 1, pion"]');
  await dice.click();
  await expect(page.getByRole("status")).toHaveText("Dapat 6! Lempar dadu lagi!");
  await expect(botPawn).toHaveAttribute("aria-label", /petak 1$/);
  await expect(dice).toBeEnabled();
  await expect(botPawn).toHaveAttribute("aria-label", /petak 10$/);
  await expect(page.getByLabel("Dok tunggu bidak, 1 bidak menunggu dadu 6")).toBeVisible();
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
